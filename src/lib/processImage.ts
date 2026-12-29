import { JPEG_DPI, type Preset } from '../config';
import { findBestJpegQuality, QualitySearchError } from './quality';
import { validateProcessedFile, type ValidationResult } from './validation';

import { verifyDecodedDimensions } from './imageInput';
import { computeFitDimensions, runCustomResize, type CustomResizeOptions } from './customResize';
import { runRangeResize, type RangeResizeOptions } from './rangeResize';
import { setJpegDensity } from './jpeg';
import {
  applyGrayscale,
  applySignatureInkBoost,
  createSignatureCleanBase,
  drawPreparedImageCanvas,
  steppedDrawImage,
} from './canvasDraw';

export interface ProcessedAsset {
  bytes: Uint8Array;
  blob: Blob;
  previewUrl: string;
  quality: number;
  padded: boolean;
  validation: ValidationResult;
}

export interface CustomProcessedAsset {
  bytes: Uint8Array;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  quality: number;
  padded: boolean;
  autoShrunk: boolean;
  validation: ValidationResult;
}

export interface CroppedSnapshot {
  bytes: Uint8Array;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

export interface RangeProcessedAsset {
  bytes: Uint8Array;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  quality: number;
  inRange: boolean;
  adjustedDimensions: boolean;
  validation: ValidationResult;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Could not encode the image as JPG.'));
          return;
        }
        try {
          resolve(new Uint8Array(await blob.arrayBuffer()));
        } catch (error) {
          reject(error);
        }
      },
      'image/jpeg',
      quality,
    );
  });
}

export async function processCroppedCanvas(
  cropped: HTMLCanvasElement,
  preset: Preset,
): Promise<ProcessedAsset> {
  const dpi = preset.dpi ?? JPEG_DPI;

  if (preset.exactSize !== false) {
    const canvas = drawPreparedImageCanvas(
      cropped,
      cropped.width,
      cropped.height,
      preset.width,
      preset.height,
      preset.cleanSignature === true,
    );
    if (preset.grayscale) applyGrayscale(canvas);

    const result = await findBestJpegQuality(
      (quality) => canvasToJpegBytes(canvas, quality),
      {
        minBytes: preset.minBytes,
        maxBytes: preset.maxBytes,
        dpi,
        minQuality: preset.minQuality,
      },
    );

    let validation = validateProcessedFile(result.bytes, preset, preset.width, preset.height);
    if (validation.pass) {
      const decoded = await verifyDecodedDimensions(result.bytes, preset.width, preset.height);
      if (!decoded.ok) {
        validation = {
          ...validation,
          pass: false,
          reason: decoded.reason ?? 'Saved JPG could not be verified.',
        };
      }
    }

    const blob = new Blob([result.bytes as BlobPart], { type: 'image/jpeg' });
    return {
      bytes: result.bytes,
      blob,
      previewUrl: URL.createObjectURL(blob),
      quality: result.quality,
      padded: result.padded,
      validation,
    };
  }

  const srcWidth = cropped.width;
  const srcHeight = cropped.height;
  const initialScale = Math.min(1, preset.width / srcWidth, preset.height / srcHeight);
  const initialWidth = Math.max(1, Math.round(srcWidth * initialScale));
  const initialHeight = Math.max(1, Math.round(srcHeight * initialScale));
  let width = initialWidth;
  let height = initialHeight;

  const minQuality = Math.min(0.99, Math.max(0, preset.minQuality ?? 0.45));
  const initialLongest = Math.max(initialWidth, initialHeight);
  const minLongestSide = Math.min(initialLongest, preset.minLongestSide ?? 600);
  const sizeLabel = preset.sizeLabel ?? `${preset.minKB}–${preset.maxKB} KB`;
  const qualityPercent = Math.round(minQuality * 100);
  const cleanBase = preset.cleanSignature
    ? createSignatureCleanBase(cropped, srcWidth, srcHeight)
    : null;

  const buildCanvas = (w: number, h: number): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, w, h);
    if (cleanBase) {
      steppedDrawImage(context, cleanBase, cleanBase.width, cleanBase.height, w, h);
      applySignatureInkBoost(canvas);
    } else {
      steppedDrawImage(context, cropped, srcWidth, srcHeight, w, h);
    }
    if (preset.grayscale) applyGrayscale(canvas);
    return canvas;
  };

  const failUnreadable = (): never => {
    throw new QualitySearchError(
      `Cannot fit ${sizeLabel} without making the image too small or blurry (legibility floor: longest side ≥ ${minLongestSide} px at ${qualityPercent}%+ JPG quality). Increase the allowed KB size or crop more tightly around the important area.`,
    );
  };

  let chosen: {
    result: { bytes: Uint8Array; quality: number; padded: boolean };
    validation: ValidationResult;
  } | null = null;

  for (let round = 0; round < 30; round += 1) {
    const canvas = buildCanvas(width, height);
    const encode = (quality: number) => canvasToJpegBytes(canvas, quality);
    try {
      const result = await findBestJpegQuality(encode, {
        minBytes: preset.minBytes,
        maxBytes: preset.maxBytes,
        dpi,
        minQuality,
      });

      let validation = validateProcessedFile(result.bytes, preset, width, height);
      if (validation.pass) {
        const decoded = await verifyDecodedDimensions(result.bytes, width, height);
        if (!decoded.ok) {
          validation = {
            ...validation,
            pass: false,
            reason: decoded.reason ?? 'Saved JPG could not be verified.',
          };
        }
      }
      chosen = { result, validation };
      break;
    } catch (error) {
      if (!(error instanceof QualitySearchError)) throw error;
      const currentLongest = Math.max(width, height);
      if (currentLongest <= minLongestSide) failUnreadable();

      const probe = setJpegDensity(await encode(minQuality), dpi);
      const estimatedScale = Math.sqrt(preset.maxBytes / Math.max(1, probe.length)) * 0.9;
      const shrinkFactor = Math.min(0.8, Math.max(0.25, estimatedScale));
      const scale = Math.max(shrinkFactor, minLongestSide / currentLongest);
      const nextWidth = Math.max(1, Math.round(width * scale));
      const nextHeight = Math.max(1, Math.round(height * scale));
      if (nextWidth === width && nextHeight === height) failUnreadable();
      width = nextWidth;
      height = nextHeight;
    }
  }

  if (!chosen) {
    throw new QualitySearchError(
      `Could not reach ${sizeLabel} after shrinking dimensions — increase the allowed KB size or crop a smaller area.`,
    );
  }

  const blob = new Blob([chosen.result.bytes as BlobPart], { type: 'image/jpeg' });
  return {
    bytes: chosen.result.bytes,
    blob,
    previewUrl: URL.createObjectURL(blob),
    quality: chosen.result.quality,
    padded: chosen.result.padded,
    validation: chosen.validation,
  };
}

export async function processCustomImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  options: CustomResizeOptions,
): Promise<CustomProcessedAsset> {
  const fitted = computeFitDimensions(sourceWidth, sourceHeight, options.maxWidth, options.maxHeight);
  const baseCanvas = drawPreparedImageCanvas(
    source,
    sourceWidth,
    sourceHeight,
    fitted.width,
    fitted.height,
    options.mode === 'signature',
  );

  const result = await runCustomResize(sourceWidth, sourceHeight, options, (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    steppedDrawImage(context, baseCanvas, baseCanvas.width, baseCanvas.height, width, height);
    if (options.mode === 'signature' && (width !== baseCanvas.width || height !== baseCanvas.height)) {
      applySignatureInkBoost(canvas);
    }
    return (quality: number) => canvasToJpegBytes(canvas, quality);
  });

  const sizeLimit = {
    minBytes: 0,
    maxBytes: options.targetKB === null ? Number.MAX_SAFE_INTEGER : options.maxBytes,
    minKB: 0,
    maxKB: options.targetKB ?? 0,
  };

  let validation = validateProcessedFile(result.bytes, sizeLimit, result.width, result.height);
  if (validation.pass) {
    const decoded = await verifyDecodedDimensions(result.bytes, result.width, result.height);
    if (!decoded.ok) {
      validation = {
        ...validation,
        pass: false,
        reason: decoded.reason ?? 'Saved JPG could not be verified.',
      };
    }
  }

  const blob = new Blob([result.bytes as BlobPart], { type: 'image/jpeg' });
  return {
    bytes: result.bytes,
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: result.width,
    height: result.height,
    quality: result.quality,
    padded: result.padded,
    autoShrunk: result.autoShrunk,
    validation,
  };
}

export async function snapshotCroppedCanvas(
  cropped: HTMLCanvasElement,
  enhanceSignature = false,
): Promise<CroppedSnapshot> {
  const canvas = drawPreparedImageCanvas(
    cropped,
    cropped.width,
    cropped.height,
    cropped.width,
    cropped.height,
    enhanceSignature,
  );

  const raw = await canvasToJpegBytes(canvas, 0.92);
  const bytes = setJpegDensity(raw, JPEG_DPI);
  const blob = new Blob([bytes as BlobPart], { type: 'image/jpeg' });
  return {
    bytes,
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function processRangeImage(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  options: RangeResizeOptions,
): Promise<RangeProcessedAsset> {
  const fitted = computeFitDimensions(sourceWidth, sourceHeight, options.maxWidth, options.maxHeight);
  const baseCanvas = drawPreparedImageCanvas(
    source,
    sourceWidth,
    sourceHeight,
    fitted.width,
    fitted.height,
    options.mode === 'signature',
  );

  const result = await runRangeResize(sourceWidth, sourceHeight, options, (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    steppedDrawImage(context, baseCanvas, baseCanvas.width, baseCanvas.height, width, height);
    if (options.mode === 'signature' && (width !== baseCanvas.width || height !== baseCanvas.height)) {
      applySignatureInkBoost(canvas);
    }
    return (quality: number) => canvasToJpegBytes(canvas, quality);
  });

  const sizeLimit = {
    minBytes: options.minBytes,
    maxBytes: options.maxBytes,
    minKB: options.minKB,
    maxKB: options.maxKB,
  };

  let validation = validateProcessedFile(result.bytes, sizeLimit, result.width, result.height);
  if (validation.pass) {
    const decoded = await verifyDecodedDimensions(result.bytes, result.width, result.height);
    if (!decoded.ok) {
      validation = {
        ...validation,
        pass: false,
        reason: decoded.reason ?? 'Saved JPG could not be verified.',
      };
    }
  }

  const blob = new Blob([result.bytes as BlobPart], { type: 'image/jpeg' });
  return {
    bytes: result.bytes,
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: result.width,
    height: result.height,
    quality: result.quality,
    inRange: result.inRange,
    adjustedDimensions: result.adjustedDimensions,
    validation,
  };
}
