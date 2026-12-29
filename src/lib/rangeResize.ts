import {
  JPEG_DPI,
  MAX_CUSTOM_DIMENSION,
  MAX_CUSTOM_TARGET_KB,
  MIN_CUSTOM_TARGET_KB,
} from '../config';
import {
  computeFitDimensions,
  GENERAL_MIN_AUTO_SHRINK_SIDE,
  MIN_RESIZE_DIMENSION,
  SIGNATURE_MIN_AUTO_SHRINK_SIDE,
  SIGNATURE_MIN_QUALITY,
  type ResizeContentMode,
} from './customResize';
import { setJpegDensity } from './jpeg';
import { QualitySearchError, type JpegEncoder } from './quality';

export const MIN_RANGE_QUALITY = 0.45;
export const MIN_RANGE_DIMENSION = MIN_RESIZE_DIMENSION;
const MAX_DIMENSION_GROWTH = 6;
const MAX_RANGE_DIMENSION_CAP = 6000;

export interface RangeResizeInput {
  minKb: string;
  maxKb: string;
  maxWidth: string;
  maxHeight: string;
  autoAdjust: boolean;
  mode?: string;
}

export interface RangeResizeOptions {
  minKB: number;
  maxKB: number;
  minBytes: number;
  maxBytes: number;
  maxWidth: number | null;
  maxHeight: number | null;
  autoAdjust: boolean;
  mode?: ResizeContentMode;
}

export type RangeResizeInputResult =
  | { ok: true; options: RangeResizeOptions }
  | { ok: false; error: string };

export interface RangeResizeOutput {
  bytes: Uint8Array;
  width: number;
  height: number;
  quality: number;
  inRange: boolean;
  adjustedDimensions: boolean;
  attempts: number;
}

export type RangeSizeEncoderFactory = (width: number, height: number) => JpegEncoder | Promise<JpegEncoder>;

interface Candidate {
  quality: number;
  bytes: Uint8Array;
}

export function isWithinByteRange(byteLength: number, minBytes: number, maxBytes: number): boolean {
  return byteLength >= minBytes && byteLength <= maxBytes;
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

export function parseRangeResizeInput(input: RangeResizeInput): RangeResizeInputResult {
  try {
    const minRaw = input.minKb.trim();
    const minKB = minRaw === '' ? 0 : Number(minRaw);
    if (!Number.isFinite(minKB) || minKB < 0 || minKB > MAX_CUSTOM_TARGET_KB) {
      return { ok: false, error: `Minimum KB must be between 0 and ${MAX_CUSTOM_TARGET_KB.toLocaleString('en-IN')} (or leave blank for 0 KB).` };
    }

    const maxRaw = input.maxKb.trim();
    if (maxRaw === '') {
      return { ok: false, error: 'Enter the maximum size in KB (for example 50 for a 20–50 KB range).' };
    }
    const maxKB = Number(maxRaw);
    if (!Number.isFinite(maxKB) || maxKB < MIN_CUSTOM_TARGET_KB || maxKB > MAX_CUSTOM_TARGET_KB) {
      return { ok: false, error: `Maximum KB must be between ${MIN_CUSTOM_TARGET_KB} and ${MAX_CUSTOM_TARGET_KB.toLocaleString('en-IN')}.` };
    }
    if (minKB >= maxKB) {
      return { ok: false, error: 'Minimum KB must be smaller than maximum KB (for example, 20 to 50 KB).' };
    }

    const maxWidth = parseOptionalDimension(input.maxWidth, 'Max width');
    const maxHeight = parseOptionalDimension(input.maxHeight, 'Max height');

    return {
      ok: true,
      options: {
        minKB,
        maxKB,
        minBytes: minKB > 0 ? Math.ceil(minKB * 1024) : 0,
        maxBytes: Math.round(maxKB * 1000),
        maxWidth,
        maxHeight,
        autoAdjust: input.autoAdjust,
        mode: input.mode === 'signature' ? 'signature' : 'general',
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid range settings.' };
  }
}

export async function findBestJpegInRange(
  encode: JpegEncoder,
  options: { minBytes: number; maxBytes: number; minQuality?: number; dpi: number; iterations?: number },
): Promise<{ best: Candidate | null; inRange: boolean; attempts: number }> {
  const minQuality = options.minQuality ?? MIN_RANGE_QUALITY;
  const iterations = options.iterations ?? 14;
  let attempts = 0;

  const encodeAt = async (quality: number): Promise<Uint8Array> => {
    attempts += 1;
    return setJpegDensity(await encode(quality), options.dpi);
  };

  let low = minQuality;
  let high = 1;
  let bestUnder: Candidate | null = null;
  let bestInRange: Candidate | null = null;

  for (let i = 0; i < iterations; i += 1) {
    const mid = (low + high) / 2;
    const candidate = await encodeAt(mid);
    if (candidate.length > options.maxBytes) {
      high = mid;
      continue;
    }
    bestUnder = { quality: mid, bytes: candidate };
    if (isWithinByteRange(candidate.length, options.minBytes, options.maxBytes)) {
      bestInRange = { quality: mid, bytes: candidate };
    }
    low = mid;
    if (bestInRange && high - low < 0.004) break;
  }

  if (bestInRange) {
    return { best: bestInRange, inRange: true, attempts };
  }
  return { best: bestUnder, inRange: false, attempts };
}

export async function runRangeResize(
  sourceWidth: number,
  sourceHeight: number,
  options: RangeResizeOptions,
  createEncoder: RangeSizeEncoderFactory,
): Promise<RangeResizeOutput> {
  const fitted = computeFitDimensions(sourceWidth, sourceHeight, options.maxWidth, options.maxHeight);
  const isSignature = options.mode === 'signature';
  const minQuality = isSignature ? SIGNATURE_MIN_QUALITY : MIN_RANGE_QUALITY;
  const qualityPercent = Math.round(minQuality * 100);
  const minShrinkSide = Math.min(
    Math.max(fitted.width, fitted.height),
    isSignature ? SIGNATURE_MIN_AUTO_SHRINK_SIDE : GENERAL_MIN_AUTO_SHRINK_SIDE,
  );
  let width = fitted.width;
  let height = fitted.height;
  let attempts = 0;
  const maxGrowSide = Math.min(
    MAX_RANGE_DIMENSION_CAP,
    Math.max(fitted.width, fitted.height, 600) * MAX_DIMENSION_GROWTH,
  );

  const adjusted = () => width !== fitted.width || height !== fitted.height;
  const makeOutput = (bytes: Uint8Array, quality: number): RangeResizeOutput => ({
    bytes,
    width,
    height,
    quality,
    inRange: isWithinByteRange(bytes.length, options.minBytes, options.maxBytes),
    adjustedDimensions: adjusted(),
    attempts,
  });

  for (let round = 0; round < 40; round += 1) {
    const encode = await createEncoder(width, height);
    const top = setJpegDensity(await encode(1), JPEG_DPI);
    attempts += 1;

    if (top.length <= options.maxBytes) {
      if (isWithinByteRange(top.length, options.minBytes, options.maxBytes) || !options.autoAdjust) {
        return makeOutput(top, 1);
      }

      const growScale = Math.min(1.5, Math.max(1.12, Math.sqrt(options.minBytes / Math.max(1, top.length)) * 1.08));
      const nextWidth = Math.round(width * growScale);
      const nextHeight = Math.round(height * growScale);
      if (
        nextWidth <= maxGrowSide &&
        nextHeight <= maxGrowSide &&
        (nextWidth !== width || nextHeight !== height)
      ) {
        width = nextWidth;
        height = nextHeight;
        continue;
      }
      return makeOutput(top, 1);
    }

    const { best, inRange, attempts: searchAttempts } = await findBestJpegInRange(encode, {
      minBytes: options.minBytes,
      maxBytes: options.maxBytes,
      minQuality,
      dpi: JPEG_DPI,
      iterations: 14,
    });
    attempts += searchAttempts;

    if (best && inRange) {
      return makeOutput(best.bytes, best.quality);
    }

    if (!options.autoAdjust) {
      if (best) return makeOutput(best.bytes, best.quality);
      throw new QualitySearchError(
        `Cannot fit ${options.maxKB} KB at ${width} × ${height} px without dropping below ${qualityPercent}% JPG quality. Turn on auto-adjust dimensions or increase the max KB.`,
      );
    }

    const currentLongest = Math.max(width, height);
    const probe = setJpegDensity(await encode(minQuality), JPEG_DPI);
    attempts += 1;
    if (probe.length <= options.maxBytes) {
      if (best) return makeOutput(best.bytes, best.quality);
      return makeOutput(probe, minQuality);
    }

    const estimatedScale = Math.sqrt(options.maxBytes / Math.max(1, probe.length)) * 0.9;
    const shrinkFactor = Math.min(0.8, Math.max(0.25, estimatedScale));
    const scale =
      currentLongest > minShrinkSide
        ? Math.max(shrinkFactor, minShrinkSide / currentLongest)
        : 1;
    const nextWidth = Math.max(MIN_RANGE_DIMENSION, Math.round(width * scale));
    const nextHeight = Math.max(MIN_RANGE_DIMENSION, Math.round(height * scale));
    if (nextWidth === width && nextHeight === height) {
      throw new QualitySearchError(
        isSignature
          ? `Could not reach ${options.minKB}–${options.maxKB} KB without making the signature tiny or blurry (stopped at ${width} × ${height} px, ${qualityPercent}%+ JPG quality). Use a larger range such as 20–50 KB or 20–100 KB.`
          : `Could not reach ${options.minKB}–${options.maxKB} KB at a readable pixel size even after shrinking to ${width} × ${height} px. Please use a larger KB range.`,
      );
    }
    width = nextWidth;
    height = nextHeight;
  }

  throw new QualitySearchError('Could not reach the desired KB range after adjusting dimensions.');
}
