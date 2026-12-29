import { parseJpegStructure, readJpegDensity } from './jpeg';
import { JPEG_DPI } from '../config';

export interface SizeLimit {
  width?: number;
  height?: number;
  minBytes: number;
  maxBytes: number;
  minKB: number;
  maxKB: number;
  dpi?: number;
  sizeLabel?: string;
}

export interface ValidationResult {
  pass: boolean;
  reason: string | null;
  width: number | null;
  height: number | null;
  bytes: number;
  kb: number;
}

export function validateProcessedFile(
  data: Uint8Array,
  preset: SizeLimit,
  expectedWidth = preset.width ?? 0,
  expectedHeight = preset.height ?? 0,
): ValidationResult {
  const size = data.length;
  const kb = size / 1000;
  const base: ValidationResult = {
    pass: false,
    reason: null,
    width: null,
    height: null,
    bytes: size,
    kb,
  };

  let structure;
  try {
    structure = parseJpegStructure(data);
  } catch (error) {
    return {
      ...base,
      reason: 'Invalid JPG file: ' + (error instanceof Error ? error.message : 'cannot be read'),
    };
  }

  base.width = structure.width;
  base.height = structure.height;

  if (structure.width !== expectedWidth || structure.height !== expectedHeight) {
    return {
      ...base,
      reason: `Wrong pixel size: ${structure.width}x${structure.height} (need ${expectedWidth}x${expectedHeight}).`,
    };
  }

  if (size < preset.minBytes || size > preset.maxBytes) {
    const needed = preset.sizeLabel ?? `${preset.minKB}-${preset.maxKB} KB`;
    return {
      ...base,
      reason: `Wrong file size: ${size.toLocaleString('en-IN')} bytes (${kb.toFixed(1)} KB), need ${needed}.`,
    };
  }

  const expectedDpi = preset.dpi ?? JPEG_DPI;
  const density = readJpegDensity(data);
  if (!density || density.units !== 1 || density.xDensity !== expectedDpi || density.yDensity !== expectedDpi) {
    return {
      ...base,
      reason: `Wrong JPEG density: expected ${expectedDpi} DPI.`,
    };
  }

  return { ...base, pass: true, reason: null };
}
