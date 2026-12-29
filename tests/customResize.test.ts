import { encode as encodeJpeg } from 'jpeg-js';
import { describe, expect, it } from 'vitest';
import {
  computeFitDimensions,
  getTargetMaxBytes,
  MIN_TARGET_QUALITY,
  parseCustomResizeInput,
  runCustomResize,
  SIGNATURE_MIN_QUALITY,
  type CustomResizeOptions,
  type SizeEncoderFactory,
} from '../src/lib/customResize';
import { parseJpegStructure, readJpegDensity } from '../src/lib/jpeg';
import { QualitySearchError } from '../src/lib/quality';
import { validateProcessedFile } from '../src/lib/validation';
import { decodeJpeg, makeSignatureEncoderFactory } from './helpers';

function makeEncoderFactory(noise: boolean): SizeEncoderFactory {
  return (width, height) => (quality) => {
    const data = Buffer.alloc(width * height * 4);
    let seed = 1234567;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        if (noise) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          data[i] = seed & 0xff;
          data[i + 1] = (seed >>> 8) & 0xff;
          data[i + 2] = (seed >>> 16) & 0xff;
        } else {
          data[i] = (x * 255) / Math.max(1, width - 1);
          data[i + 1] = (y * 255) / Math.max(1, height - 1);
          data[i + 2] = ((x + y) * 128) / Math.max(1, width + height - 2);
        }
        data[i + 3] = 255;
      }
    }
    const q = Math.max(1, Math.min(100, Math.round(quality * 100)));
    return new Uint8Array(encodeJpeg({ data, width, height }, q).data);
  };
}

function optionsFrom(
  targetKb: string,
  desiredWidth = '',
  desiredHeight = '',
  autoShrink = true,
): CustomResizeOptions {
  const parsed = parseCustomResizeInput({ targetKb, desiredWidth, desiredHeight, autoShrink });
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.options;
}

describe('custom resize input parsing', () => {
  it('accepts target KB alone, pixel dimensions alone, or both', () => {
    expect(parseCustomResizeInput({ targetKb: '50', desiredWidth: '', desiredHeight: '', autoShrink: true }).ok).toBe(true);
    expect(parseCustomResizeInput({ targetKb: '', desiredWidth: '600', desiredHeight: '', autoShrink: true }).ok).toBe(true);
    expect(parseCustomResizeInput({ targetKb: '20', desiredWidth: '400', desiredHeight: '500', autoShrink: false }).ok).toBe(true);
  });

  it('rejects when all size fields are empty', () => {
    const result = parseCustomResizeInput({ targetKb: '  ', desiredWidth: '', desiredHeight: '', autoShrink: true });
    expect(result.ok).toBe(false);
  });

  it('rejects out-of-range or invalid KB targets', () => {
    for (const targetKb of ['0', '-5', '0.5', 'abc', '999999']) {
      expect(parseCustomResizeInput({ targetKb, desiredWidth: '100', desiredHeight: '', autoShrink: true }).ok).toBe(false);
    }
  });

  it('rejects invalid pixel dimensions', () => {
    for (const desiredWidth of ['0', '-10', '12.5', 'abc', '999999']) {
      expect(parseCustomResizeInput({ targetKb: '', desiredWidth, desiredHeight: '', autoShrink: true }).ok).toBe(false);
    }
  });

  it('produces byte bounds under the 1 KB = 1000 rule', () => {
    for (const kb of [1, 10, 20, 50, 200]) {
      const maxBytes = getTargetMaxBytes(kb);
      expect(maxBytes).toBe(kb * 1000);
      expect(maxBytes).toBeLessThan(kb * 1024);
    }
  });
});

describe('computeFitDimensions', () => {
  it('keeps original size when no dimensions are given', () => {
    expect(computeFitDimensions(800, 600, null, null)).toEqual({ width: 800, height: 600 });
  });

  it('fits inside a bounding box without distortion', () => {
    expect(computeFitDimensions(800, 600, 400, 400)).toEqual({ width: 400, height: 300 });
    expect(computeFitDimensions(600, 800, 400, 400)).toEqual({ width: 300, height: 400 });
  });

  it('supports width-only, height-only, and explicit upscaling', () => {
    expect(computeFitDimensions(800, 600, 400, null)).toEqual({ width: 400, height: 300 });
    expect(computeFitDimensions(800, 600, null, 300)).toEqual({ width: 400, height: 300 });
    expect(computeFitDimensions(100, 50, 200, null)).toEqual({ width: 200, height: 100 });
  });
});

function downsampleRgba(
  data: Uint8Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Uint8Array {
  const out = new Uint8Array(dstW * dstH * 4);
  for (let y = 0; y < dstH; y += 1) {
    const y0 = Math.floor((y * srcH) / dstH);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * srcH) / dstH));
    for (let x = 0; x < dstW; x += 1) {
      const x0 = Math.floor((x * srcW) / dstW);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * srcW) / dstW));
      const sums = [0, 0, 0];
      let count = 0;
      for (let yy = y0; yy < y1; yy += 1) {
        for (let xx = x0; xx < x1; xx += 1) {
          const idx = (yy * srcW + xx) * 4;
          sums[0] += data[idx];
          sums[1] += data[idx + 1];
          sums[2] += data[idx + 2];
          count += 1;
        }
      }
      const outIdx = (y * dstW + x) * 4;
      out[outIdx] = Math.round(sums[0] / count);
      out[outIdx + 1] = Math.round(sums[1] / count);
      out[outIdx + 2] = Math.round(sums[2] / count);
      out[outIdx + 3] = 255;
    }
  }
  return out;
}

function psnr(a: Uint8Array, b: Uint8Array): number {
  let sumSq = 0;
  let samples = 0;
  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 3; c += 1) {
      const diff = a[i + c] - b[i + c];
      sumSq += diff * diff;
      samples += 1;
    }
  }
  const mse = sumSq / samples;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}

describe('runCustomResize', () => {
  it('fits under the target KB using quality search without padding', async () => {
    const options = optionsFrom('50');
    const result = await runCustomResize(800, 600, options, makeEncoderFactory(false));

    expect(result.bytes.length).toBeLessThanOrEqual(options.maxBytes);
    expect(result.quality).toBeGreaterThanOrEqual(MIN_TARGET_QUALITY);
    expect(result.padded).toBe(false);
    expect(result.width).toBe(800);
    expect(result.height).toBe(600);
    expect(result.autoShrunk).toBe(false);
    expect(parseJpegStructure(result.bytes).width).toBe(800);
    expect(readJpegDensity(result.bytes)).toEqual({ units: 1, xDensity: 200, yDensity: 200 });
    expect(decodeJpeg(result.bytes).width).toBe(800);
  });

  it('never pads small images with dummy metadata to reach target KB', async () => {
    const options = optionsFrom('50');
    const result = await runCustomResize(24, 24, options, makeEncoderFactory(false));

    expect(result.padded).toBe(false);
    expect(result.quality).toBe(1);
    expect(result.bytes.length).toBeLessThanOrEqual(options.maxBytes);
    expect(validateProcessedFile(result.bytes, { ...options, minBytes: 0, minKB: 0, maxKB: 50 }, 24, 24).pass).toBe(true);
    expect(decodeJpeg(result.bytes).height).toBe(24);
  });

  it('shrinks pixel dimensions to hit small KB targets while keeping healthy JPG quality and 200 px floor', async () => {
    const options = optionsFrom('30', '', '', true);
    const result = await runCustomResize(1200, 900, options, makeEncoderFactory(true));

    expect(result.autoShrunk).toBe(true);
    expect(result.width).toBeLessThan(1200);
    expect(result.height).toBeLessThan(900);
    expect(Math.max(result.width, result.height)).toBeGreaterThanOrEqual(200);
    expect(result.quality).toBeGreaterThanOrEqual(MIN_TARGET_QUALITY);
    expect(result.padded).toBe(false);
    expect(result.bytes.length).toBeLessThanOrEqual(30000);
    const decoded = decodeJpeg(result.bytes);
    expect(decoded.width).toBe(result.width);
    expect(decoded.height).toBe(result.height);
  });

  it('preserves clear visual detail (PSNR) instead of crushing quality on a photo', async () => {
    const srcW = 1200;
    const srcH = 900;
    const photoFactory: SizeEncoderFactory = (w, h) => (quality) => {
      const data = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const i = (y * w + x) * 4;
          const nx = x / w;
          const ny = y / h;
          const wave = Math.sin(nx * 40 + ny * 25) * 12 + Math.cos(ny * 60) * 8;
          data[i] = Math.min(255, Math.max(0, Math.round(210 * (1 - ny * 0.5) + wave)));
          data[i + 1] = Math.min(255, Math.max(0, Math.round(170 * (1 - nx * 0.4) + wave * 0.8)));
          data[i + 2] = Math.min(255, Math.max(0, Math.round(140 + 60 * Math.sin(nx * 6) + wave * 0.5)));
          data[i + 3] = 255;
        }
      }
      const q = Math.max(1, Math.min(100, Math.round(quality * 100)));
      return new Uint8Array(encodeJpeg({ data, width: w, height: h }, q).data);
    };

    const referenceEncode = await photoFactory(srcW, srcH);
    const referencePixels = decodeJpeg(await referenceEncode(1)).data;

    const options = optionsFrom('20', '', '', true);
    const result = await runCustomResize(srcW, srcH, options, photoFactory);
    const decoded = decodeJpeg(result.bytes);

    expect(result.bytes.length).toBeLessThanOrEqual(20000);
    expect(result.quality).toBeGreaterThanOrEqual(MIN_TARGET_QUALITY);
    const referenceDownscaled = downsampleRgba(referencePixels, srcW, srcH, decoded.width, decoded.height);
    expect(psnr(referenceDownscaled, decoded.data)).toBeGreaterThan(35);
  });

  it('fails with a helpful reason when auto-shrink is disabled and target cannot be met', async () => {
    const options = optionsFrom('3', '', '', false);
    await expect(
      runCustomResize(800, 600, options, makeEncoderFactory(true)),
    ).rejects.toThrow(QualitySearchError);
    await expect(
      runCustomResize(800, 600, options, makeEncoderFactory(true)),
    ).rejects.toThrow(/auto-shrink/i);
  });

  it('resizes to exact pixel dimensions at high quality when target KB is blank', async () => {
    const options = optionsFrom('', '400', '');
    const result = await runCustomResize(800, 600, options, makeEncoderFactory(false));

    expect(result.width).toBe(400);
    expect(result.height).toBe(300);
    expect(result.padded).toBe(false);
    expect(result.quality).toBeCloseTo(0.92);
    expect(decodeJpeg(result.bytes)).toMatchObject({ width: 400, height: 300 });
  });

  it('parses signature mode and defaults to general mode', () => {
    const sig = parseCustomResizeInput({
      targetKb: '20',
      desiredWidth: '',
      desiredHeight: '',
      autoShrink: true,
      mode: 'signature',
    });
    expect(sig.ok && sig.options.mode).toBe('signature');
    expect(optionsFrom('20').mode).toBe('general');
  });

  it('keeps signature mode at 78%+ JPG quality and never below 400 px longest side', async () => {
    const options: CustomResizeOptions = { ...optionsFrom('20', '', '', true), mode: 'signature' };
    const result = await runCustomResize(1400, 600, options, makeSignatureEncoderFactory(true));

    expect(result.bytes.length).toBeLessThanOrEqual(20000);
    expect(result.quality).toBeGreaterThanOrEqual(SIGNATURE_MIN_QUALITY);
    expect(Math.max(result.width, result.height)).toBeGreaterThanOrEqual(400);
    expect(result.bytes.length).toBeGreaterThan(0);
  });

  it('refuses tiny blurry signatures instead of shrinking past 400 px or below 78% quality', async () => {
    const options: CustomResizeOptions = { ...optionsFrom('2', '', '', true), mode: 'signature' };
    const failure = await runCustomResize(1600, 680, options, makeEncoderFactory(true)).then(
      () => null,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(QualitySearchError);
    expect(failure instanceof Error ? failure.message : '').toMatch(/400/);
  });

  it('mentions the 78% quality floor and typical signature KB limits when auto-shrink is off', async () => {
    const options: CustomResizeOptions = { ...optionsFrom('3', '', '', false), mode: 'signature' };
    await expect(
      runCustomResize(1200, 500, options, makeSignatureEncoderFactory(true)),
    ).rejects.toThrow(/78%/);
  });

  it('never auto-shrinks general mode below 200 px longest side to chase tiny KB targets', async () => {
    const options = optionsFrom('2', '', '', true);
    await expect(
      runCustomResize(1200, 900, options, makeEncoderFactory(true)),
    ).rejects.toThrow(/200 px/);
  });
});
