import { describe, expect, it, vi } from 'vitest';
import { findBestJpegQuality, QualitySearchError } from '../src/lib/quality';
import { readJpegDensity } from '../src/lib/jpeg';
import { JPEG_DPI } from '../src/config';
import { makeSizeEncoder } from './helpers';

const bounds = { minBytes: 20480, maxBytes: 50000, dpi: JPEG_DPI };

describe('quality binary search', () => {
  it('finds the highest quality that fits under the maximum', async () => {
    const encode = vi.fn(makeSizeEncoder(1000, 60000));
    const result = await findBestJpegQuality(encode, bounds);

    expect(result.bytes.length).toBeGreaterThanOrEqual(bounds.minBytes);
    expect(result.bytes.length).toBeLessThanOrEqual(bounds.maxBytes);
    expect(result.quality).toBeGreaterThan(0.82);
    expect(result.quality).toBeLessThan(0.84);
    expect(result.padded).toBe(false);
    expect(result.attempts).toBeGreaterThan(1);
    expect(readJpegDensity(result.bytes)).toEqual({
      units: 1,
      xDensity: 200,
      yDensity: 200,
    });
  });

  it('keeps top quality and pads when top quality is already under the maximum', async () => {
    const encode = vi.fn(makeSizeEncoder(1000, 18000));
    const result = await findBestJpegQuality(encode, bounds);

    expect(result.quality).toBe(1);
    expect(result.padded).toBe(true);
    expect(result.bytes.length).toBe(bounds.minBytes);
    expect(encode).toHaveBeenCalledTimes(1);
  });

  it('pads when the best quality under the maximum falls below the minimum', async () => {
    const simulate = makeSizeEncoder(1000, 60000);
    const base = simulate(0.01);
    const oversized = simulate(1);
    const encode = (quality: number) => (quality <= 0.5 ? base : oversized);
    const result = await findBestJpegQuality(encode, bounds);

    expect(result.padded).toBe(true);
    expect(result.bytes.length).toBeGreaterThanOrEqual(bounds.minBytes);
    expect(result.bytes.length).toBeLessThanOrEqual(bounds.maxBytes);
  });

  it('supports async encoders', async () => {
    const encode = vi.fn(async (quality: number) => makeSizeEncoder(1000, 60000)(quality));
    const result = await findBestJpegQuality(encode, bounds);
    expect(result.bytes.length).toBeLessThanOrEqual(bounds.maxBytes);
    expect(result.quality).toBeGreaterThan(0.82);
  });

  it('throws when even the lowest quality exceeds the maximum', async () => {
    const oversized = makeSizeEncoder(1000, 60000)(1);
    const encode = () => oversized;
    await expect(findBestJpegQuality(encode, bounds)).rejects.toBeInstanceOf(QualitySearchError);
  });

  it('rejects invalid bounds', async () => {
    const encode = () => new Uint8Array(1000);
    await expect(
      findBestJpegQuality(encode, { minBytes: 50000, maxBytes: 20480, dpi: JPEG_DPI }),
    ).rejects.toBeInstanceOf(QualitySearchError);
  });

  it('never returns a quality below minQuality', async () => {
    const encode = makeSizeEncoder(1000, 60000);
    const result = await findBestJpegQuality(encode, { ...bounds, minQuality: 0.5 });
    expect(result.quality).toBeGreaterThanOrEqual(0.5);
    expect(result.bytes.length).toBeLessThanOrEqual(bounds.maxBytes);
  });

  it('throws when the size limit cannot be met at or above minQuality', async () => {
    const encode = makeSizeEncoder(1000, 60000);
    await expect(
      findBestJpegQuality(encode, { ...bounds, minQuality: 0.9 }),
    ).rejects.toBeInstanceOf(QualitySearchError);
  });

  it('rejects invalid minQuality values', async () => {
    const encode = () => new Uint8Array(1000);
    for (const minQuality of [-0.1, 1, 1.5, Number.NaN]) {
      await expect(
        findBestJpegQuality(encode, { ...bounds, minQuality }),
      ).rejects.toBeInstanceOf(QualitySearchError);
    }
  });
});
