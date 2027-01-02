import { encode as encodeJpeg } from 'jpeg-js';
import { describe, expect, it } from 'vitest';
import { JPEG_DPI } from '../src/config';
import { countCommentBytes, readJpegDensity } from '../src/lib/jpeg';
import { QualitySearchError } from '../src/lib/quality';
import {
  MIN_RANGE_QUALITY,
  isWithinByteRange,
  parseRangeResizeInput,
  runRangeResize,
  type RangeResizeOptions,
} from '../src/lib/rangeResize';
import { decodeJpeg, makeSignatureEncoderFactory } from './helpers';

function makeRgba(width: number, height: number, noise = true): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const n = noise ? (rand() - 0.5) * 120 : 0;
      data[i] = Math.max(0, Math.min(255, Math.round(140 + 80 * Math.sin(x / 23) + n)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(130 + 70 * Math.cos(y / 19) + n)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(120 + 60 * Math.sin((x + y) / 31) + n)));
      data[i + 3] = 255;
    }
  }
  return data;
}

function makeRealEncoderFactory(sourceWidth: number, sourceHeight: number, noise = true) {
  const source = makeRgba(sourceWidth, sourceHeight, noise);
  const cache = new Map<string, Uint8ClampedArray>();
  return (width: number, height: number) => {
    const key = `${width}x${height}`;
    let rgba = cache.get(key);
    if (!rgba) {
      rgba = width === sourceWidth && height === sourceHeight
        ? source
        : resampleNearest(source, sourceWidth, sourceHeight, width, height);
      cache.set(key, rgba);
    }
    return async (quality: number) => {
      const encoded = encodeJpeg({ data: rgba, width, height }, Math.round(quality * 100));
      return new Uint8Array(encoded.data);
    };
  };
}

function resampleNearest(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dw * dh * 4);
  for (let y = 0; y < dh; y += 1) {
    const sy = Math.min(sh - 1, Math.floor((y * sh) / dh));
    for (let x = 0; x < dw; x += 1) {
      const sx = Math.min(sw - 1, Math.floor((x * sw) / dw));
      const si = (sy * sw + sx) * 4;
      const di = (y * dw + x) * 4;
      out[di] = src[si];
      out[di + 1] = src[si + 1];
      out[di + 2] = src[si + 2];
      out[di + 3] = 255;
    }
  }
  return out;
}

function optionsFor(minKB: number, maxKB: number, autoAdjust = true): RangeResizeOptions {
  return {
    minKB,
    maxKB,
    minBytes: minKB > 0 ? Math.ceil(minKB * 1024) : 0,
    maxBytes: Math.round(maxKB * 1000),
    maxWidth: null,
    maxHeight: null,
    autoAdjust,
  };
}

describe('parseRangeResizeInput', () => {
  it('defaults a blank minimum to 0 KB and accepts presets like 0–50 KB', () => {
    const result = parseRangeResizeInput({ minKb: '', maxKb: '50', maxWidth: '', maxHeight: '', autoAdjust: true });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.options.minKB).toBe(0);
      expect(result.options.minBytes).toBe(0);
      expect(result.options.maxBytes).toBe(50000);
      expect(result.options.maxWidth).toBeNull();
    }
  });

  it('parses 20–50 KB with optional max dimensions', () => {
    const result = parseRangeResizeInput({
      minKb: '20',
      maxKb: '50',
      maxWidth: '800',
      maxHeight: '600',
      autoAdjust: true,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.options).toMatchObject({ minKB: 20, maxKB: 50, minBytes: 20480, maxBytes: 50000, maxWidth: 800, maxHeight: 600, autoAdjust: true });
    }
  });

  it('rejects missing max KB, min >= max, and invalid dimensions', () => {
    expect(parseRangeResizeInput({ minKb: '20', maxKb: '', maxWidth: '', maxHeight: '', autoAdjust: true }).ok).toBe(false);
    expect(parseRangeResizeInput({ minKb: '50', maxKb: '50', maxWidth: '', maxHeight: '', autoAdjust: true }).ok).toBe(false);
    expect(parseRangeResizeInput({ minKb: '60', maxKb: '50', maxWidth: '', maxHeight: '', autoAdjust: true }).ok).toBe(false);
    expect(parseRangeResizeInput({ minKb: '-5', maxKb: '50', maxWidth: '', maxHeight: '', autoAdjust: true }).ok).toBe(false);
    expect(parseRangeResizeInput({ minKb: '20', maxKb: '50', maxWidth: '0', maxHeight: '', autoAdjust: true }).ok).toBe(false);
  });
});

describe('isWithinByteRange', () => {
  it('includes exact boundaries', () => {
    expect(isWithinByteRange(20000, 20000, 50000)).toBe(true);
    expect(isWithinByteRange(50000, 20000, 50000)).toBe(true);
    expect(isWithinByteRange(19999, 20000, 50000)).toBe(false);
    expect(isWithinByteRange(50001, 20000, 50000)).toBe(false);
  });
});

describe('runRangeResize', () => {
  it('keeps quality 1 and exact crop dimensions when already inside the range', async () => {
    const sw = 600;
    const sh = 600;
    const factory = makeRealEncoderFactory(sw, sh, true);
    const encode = factory(sw, sh);
    const q1 = await encode(1);
    const rangeOptions: RangeResizeOptions = {
      minKB: (q1.length - 20000) / 1000,
      maxKB: (q1.length + 20000) / 1000,
      minBytes: q1.length - 20000,
      maxBytes: q1.length + 20000,
      maxWidth: null,
      maxHeight: null,
      autoAdjust: true,
    };

    const result = await runRangeResize(sw, sh, rangeOptions, factory);
    expect(result.quality).toBe(1);
    expect(result.inRange).toBe(true);
    expect(result.adjustedDimensions).toBe(false);
    expect(result.width).toBe(sw);
    expect(result.height).toBe(sh);
    expect(countCommentBytes(result.bytes)).toBe(0);
    const decoded = decodeJpeg(result.bytes);
    expect(decoded.width).toBe(sw);
    expect(decoded.height).toBe(sh);
    expect(readJpegDensity(result.bytes)).toEqual({ units: 1, xDensity: JPEG_DPI, yDensity: JPEG_DPI });
  });

  it('shrinks oversized crops into 20–50 KB without dropping below 45% quality or padding', async () => {
    const result = await runRangeResize(1600, 1200, optionsFor(20, 50), makeRealEncoderFactory(1600, 1200, true));
    expect(result.inRange).toBe(true);
    expect(result.bytes.length).toBeGreaterThanOrEqual(20480);
    expect(result.bytes.length).toBeLessThanOrEqual(50000);
    expect(result.quality).toBeGreaterThanOrEqual(MIN_RANGE_QUALITY);
    expect(result.width).toBeLessThan(1600);
    expect(result.width).toBeGreaterThanOrEqual(16);
    expect(Math.abs(result.width / result.height - 1600 / 1200)).toBeLessThan(0.03);
    expect(countCommentBytes(result.bytes)).toBe(0);

    const decoded = decodeJpeg(result.bytes);
    expect(decoded.width).toBe(result.width);
    expect(decoded.height).toBe(result.height);
    expect(readJpegDensity(result.bytes)).toEqual({ units: 1, xDensity: JPEG_DPI, yDensity: JPEG_DPI });
  });

  it('respects a 0–50 KB range so small cropped images pass at full quality', async () => {
    const result = await runRangeResize(200, 200, optionsFor(0, 50), makeRealEncoderFactory(200, 200, false));
    expect(result.inRange).toBe(true);
    expect(result.bytes.length).toBeLessThanOrEqual(50000);
    expect(countCommentBytes(result.bytes)).toBe(0);
  });

  it('can adjust small images upward to reach min KB without comment padding when autoAdjust is on', async () => {
    const result = await runRangeResize(64, 64, optionsFor(20, 50), makeRealEncoderFactory(64, 64, true));
    expect(countCommentBytes(result.bytes)).toBe(0);
    if (result.inRange) {
      expect(result.adjustedDimensions).toBe(true);
      expect(result.width).toBeGreaterThan(64);
    }
    expect(result.bytes.length).toBeLessThanOrEqual(50000);
  });

  it('never lowers quality below the 45% floor even when maxBytes cannot be met', async () => {
    try {
      const result = await runRangeResize(2000, 2000, optionsFor(1, 4, false), makeRealEncoderFactory(2000, 2000, true));
      expect(result.quality).toBeGreaterThanOrEqual(MIN_RANGE_QUALITY);
      expect(countCommentBytes(result.bytes)).toBe(0);
    } catch (error) {
      expect(error).toBeInstanceOf(QualitySearchError);
    }
  }, 20_000);

  it('hits IBPS 10–20 KB range in signature mode without dropping below 78% quality or 400 px', async () => {
    const parsed = parseRangeResizeInput({
      minKb: '10',
      maxKb: '20',
      maxWidth: '',
      maxHeight: '',
      autoAdjust: true,
      mode: 'signature',
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const result = await runRangeResize(1400, 600, parsed.options, makeSignatureEncoderFactory(true));
    expect(result.inRange).toBe(true);
    expect(result.bytes.length).toBeGreaterThanOrEqual(parsed.options.minBytes);
    expect(result.bytes.length).toBeLessThanOrEqual(20000);
    expect(result.quality).toBeGreaterThanOrEqual(0.78);
    expect(Math.max(result.width, result.height)).toBeGreaterThanOrEqual(400);
  });

  it('refuses impossible tiny signature ranges at the 400 px floor instead of returning miniature blobs', async () => {
    const options: RangeResizeOptions = { ...optionsFor(1, 2), mode: 'signature' };
    const failure = await runRangeResize(1600, 680, options, makeRealEncoderFactory(1600, 680, true)).then(
      () => null,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(QualitySearchError);
    expect(failure instanceof Error ? failure.message : '').toMatch(/20–50 KB|20–100 KB/);
  });

  it('never auto-shrinks general range below 200 px longest side', async () => {
    await expect(
      runRangeResize(1200, 900, optionsFor(1, 2, true), makeRealEncoderFactory(1200, 900, true)),
    ).rejects.toThrow(/200 ×|readable pixel size/i);

    const okRange = await runRangeResize(1200, 900, optionsFor(25, 35, true), makeRealEncoderFactory(1200, 900, true));
    expect(okRange.inRange).toBe(true);
    expect(Math.max(okRange.width, okRange.height)).toBeGreaterThanOrEqual(200);
    expect(okRange.quality).toBeGreaterThanOrEqual(0.45);
  });
});
