import {
  JPEG_DPI,
  MAX_CUSTOM_DIMENSION,
  MAX_CUSTOM_TARGET_KB,
  MIN_CUSTOM_TARGET_KB,
} from '../config';
import { setJpegDensity } from './jpeg';
import { findBestJpegQuality, QualitySearchError, type JpegEncoder } from './quality';

export type ResizeContentMode = 'general' | 'signature';

export interface CustomResizeInput {
  targetKb: string;
  desiredWidth: string;
  desiredHeight: string;
  autoShrink: boolean;
  mode?: string;
}

export interface CustomResizeOptions {
  targetKB: number | null;
  maxBytes: number;
  maxWidth: number | null;
  maxHeight: number | null;
  autoShrink: boolean;
  mode?: ResizeContentMode;
}

export type CustomResizeInputResult =
  | { ok: true; options: CustomResizeOptions }
  | { ok: false; error: string };

export interface CustomResizeOutput {
  bytes: Uint8Array;
  width: number;
  height: number;
  quality: number;
  padded: boolean;
  autoShrunk: boolean;
  attempts: number;
}

export type SizeEncoderFactory = (width: number, height: number) => JpegEncoder | Promise<JpegEncoder>;

export const MIN_RESIZE_DIMENSION = 16;
export const MIN_TARGET_QUALITY = 0.45;
export const SIGNATURE_MIN_QUALITY = 0.78;
export const GENERAL_MIN_AUTO_SHRINK_SIDE = 200;
export const SIGNATURE_MIN_AUTO_SHRINK_SIDE = 400;
const DIMENSIONS_ONLY_QUALITY = 0.92;
const MAX_SHRINK_ROUNDS = 40;

export function getTargetMaxBytes(targetKB: number): number {
  return Math.round(targetKB * 1000);
}

function parseOptionalDimension(raw: string, label: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed);
  if (!Number.isInteger(value) || value < 1 || value > MAX_CUSTOM_DIMENSION) {
    throw new Error(`${label} must be a whole number between 1 and ${MAX_CUSTOM_DIMENSION.toLocaleString('en-IN')} px.`);
  }
  return value;
}

export function parseCustomResizeInput(input: CustomResizeInput): CustomResizeInputResult {
  try {
    const kbRaw = input.targetKb.trim();
    let targetKB: number | null = null;
    let maxBytes = Number.MAX_SAFE_INTEGER;

    if (kbRaw !== '') {
      const kb = Number(kbRaw);
      if (!Number.isFinite(kb) || kb < MIN_CUSTOM_TARGET_KB || kb > MAX_CUSTOM_TARGET_KB) {
        return {
          ok: false,
          error: `Target size must be between ${MIN_CUSTOM_TARGET_KB} and ${MAX_CUSTOM_TARGET_KB.toLocaleString('en-IN')} KB (or leave blank for pixel-only resize).`,
        };
      }
      targetKB = kb;
      maxBytes = getTargetMaxBytes(kb);
    }

    const maxWidth = parseOptionalDimension(input.desiredWidth, 'Desired width');
    const maxHeight = parseOptionalDimension(input.desiredHeight, 'Desired height');

    if (targetKB === null && maxWidth === null && maxHeight === null) {
      return {
        ok: false,
        error: 'Enter a target size in KB, a desired width or height in pixels, or both.',
      };
    }

    return {
      ok: true,
      options: {
        targetKB,
        maxBytes,
        maxWidth,
        maxHeight,
        autoShrink: input.autoShrink,
        mode: input.mode === 'signature' ? 'signature' : 'general',
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid size settings.' };
  }
}

export function computeFitDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth: number | null,
  maxHeight: number | null,
): { width: number; height: number } {
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('Source image dimensions must be positive.');
  }
  if (maxWidth === null && maxHeight === null) {
    return { width: Math.round(sourceWidth), height: Math.round(sourceHeight) };
  }

  const scaleX = maxWidth !== null ? maxWidth / sourceWidth : Number.POSITIVE_INFINITY;
  const scaleY = maxHeight !== null ? maxHeight / sourceHeight : Number.POSITIVE_INFINITY;
  const scale = Math.min(scaleX, scaleY);
  if (!Number.isFinite(scale) || scale <= 0) {
    return { width: Math.round(sourceWidth), height: Math.round(sourceHeight) };
  }

  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

function formatKbLimit(targetKB: number): string {
  return Number.isInteger(targetKB) ? String(targetKB) : targetKB.toFixed(1);
}

export async function runCustomResize(
  sourceWidth: number,
  sourceHeight: number,
  options: CustomResizeOptions,
  createEncoder: SizeEncoderFactory,
): Promise<CustomResizeOutput> {
  const fitted = computeFitDimensions(sourceWidth, sourceHeight, options.maxWidth, options.maxHeight);
  const isSignature = options.mode === 'signature';
  const minQuality = isSignature ? SIGNATURE_MIN_QUALITY : MIN_TARGET_QUALITY;
  const minShrinkSide = Math.min(
    Math.max(fitted.width, fitted.height),
    isSignature ? SIGNATURE_MIN_AUTO_SHRINK_SIDE : GENERAL_MIN_AUTO_SHRINK_SIDE,
  );
  let width = fitted.width;
  let height = fitted.height;
  let totalAttempts = 0;

  for (let round = 0; round < MAX_SHRINK_ROUNDS; round += 1) {
    const encode = await createEncoder(width, height);

    if (options.targetKB === null) {
      totalAttempts += 1;
      const raw = await encode(DIMENSIONS_ONLY_QUALITY);
      const bytes = setJpegDensity(raw, JPEG_DPI);
      return {
        bytes,
        width,
        height,
        quality: DIMENSIONS_ONLY_QUALITY,
        padded: false,
        autoShrunk: width !== fitted.width || height !== fitted.height,
        attempts: totalAttempts,
      };
    }

    try {
      const result = await findBestJpegQuality(encode, {
        minBytes: 0,
        maxBytes: options.maxBytes,
        dpi: JPEG_DPI,
        iterations: 10,
        minQuality,
      });
      totalAttempts += result.attempts;
      return {
        bytes: result.bytes,
        width,
        height,
        quality: result.quality,
        padded: false,
        autoShrunk: width !== fitted.width || height !== fitted.height,
        attempts: totalAttempts,
      };
    } catch (error) {
      if (!(error instanceof QualitySearchError)) throw error;
      const kbLabel = formatKbLimit(options.targetKB);
      const qualityPercent = Math.round(minQuality * 100);
      if (!options.autoShrink) {
        throw new QualitySearchError(
          isSignature
            ? `Cannot reach ${kbLabel} KB at ${width} × ${height} px without dropping below ${qualityPercent}% JPG quality. Increase the target KB (typical signature limits are 20–100 KB) or turn on auto-shrink dimensions.`
            : `Cannot reach ${kbLabel} KB at ${width} × ${height} px without dropping below ${qualityPercent}% JPG quality. Turn on auto-shrink dimensions or increase the target KB.`,
        );
      }

      const currentLongest = Math.max(width, height);

      const probe = setJpegDensity(await encode(minQuality), JPEG_DPI);
      totalAttempts += 1;
      const estimatedScale = Math.sqrt(options.maxBytes / Math.max(1, probe.length)) * 0.9;
      const shrinkFactor = Math.min(0.8, Math.max(0.25, estimatedScale));
      const scale =
        currentLongest > minShrinkSide
          ? Math.max(shrinkFactor, minShrinkSide / currentLongest)
          : 1;
      const nextWidth = Math.max(MIN_RESIZE_DIMENSION, Math.round(width * scale));
      const nextHeight = Math.max(MIN_RESIZE_DIMENSION, Math.round(height * scale));
      if (nextWidth === width && nextHeight === height) {
        throw new QualitySearchError(
          isSignature
            ? `Cannot fit ${kbLabel} KB without making the signature blurry or tiny (minimum readable size ${minShrinkSide} px longest side at ${qualityPercent}%+ JPG quality). Increase target KB to at least 20–50 KB.`
            : `Could not reach ${kbLabel} KB at a readable pixel size (minimum ${minShrinkSide} px longest side at ${qualityPercent}%+ JPG quality). Please use a larger target KB.`,
        );
      }
      width = nextWidth;
      height = nextHeight;
    }
  }

  throw new QualitySearchError('Could not reach the target file size after shrinking dimensions.');
}
