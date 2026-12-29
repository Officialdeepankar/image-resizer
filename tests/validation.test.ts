import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/config';
import { validateProcessedFile } from '../src/lib/validation';
import { padJpegWithComments, setJpegDensity } from '../src/lib/jpeg';
import { makeTestJpeg } from './helpers';

function validPhoto(bytes = 25000): Uint8Array {
  const base = makeTestJpeg(PRESETS.photo.width, PRESETS.photo.height, 30);
  return setJpegDensity(padJpegWithComments(base, bytes, bytes), 200);
}

describe('size validation', () => {
  it('passes a valid photo with exact pixel dimensions, size and density', () => {
    const result = validateProcessedFile(validPhoto(25000), PRESETS.photo);
    expect(result.pass).toBe(true);
    expect(result.reason).toBeNull();
    expect(result.width).toBe(200);
    expect(result.height).toBe(230);
    expect(result.bytes).toBe(25000);
  });

  it('passes safe boundary sizes for both presets', () => {
    const tinyBase = makeTestJpeg(16, 16, 50);
    for (const preset of [PRESETS.photo, PRESETS.signature]) {
      for (const size of [preset.minBytes, preset.maxBytes]) {
        const data = setJpegDensity(padJpegWithComments(tinyBase, size, size), 200);
        const result = validateProcessedFile(data, preset, 16, 16);
        expect(result.pass).toBe(true);
      }
    }
  });

  it('fails with reason on wrong pixel dimensions', () => {
    const data = setJpegDensity(padJpegWithComments(makeTestJpeg(199, 230, 30), 25000, 25000), 200);
    const result = validateProcessedFile(data, PRESETS.photo);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain('Wrong pixel size');
    expect(result.reason).toContain('199x230');
  });

  it('fails with reason when below the minimum size', () => {
    const result = validateProcessedFile(validPhoto(20479), PRESETS.photo);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain('Wrong file size');
    expect(result.reason).toContain('20-50 KB');
  });

  it('fails with reason when above the maximum size', () => {
    const result = validateProcessedFile(validPhoto(50001), PRESETS.photo);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain('Wrong file size');
  });

  it('fails with reason when the density header is not 200 DPI', () => {
    const data = setJpegDensity(validPhoto(), 96);
    const result = validateProcessedFile(data, PRESETS.photo);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain('Wrong JPEG density');
  });

  it('fails with reason on corrupted or non-JPEG bytes', () => {
    const result = validateProcessedFile(new Uint8Array([1, 2, 3, 4, 5]), PRESETS.signature);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain('Invalid JPG file');
  });

  it('honours per-preset DPI overrides and sizeLabel messages', () => {
    const preset = {
      minBytes: 0,
      maxBytes: 29999,
      minKB: 0,
      maxKB: 30,
      dpi: 300,
      sizeLabel: 'Under 30 KB',
    };
    const base = makeTestJpeg(213, 213, 60);

    const at300 = validateProcessedFile(setJpegDensity(padJpegWithComments(base, 25000, 25000), 300), preset, 213, 213);
    expect(at300.pass).toBe(true);

    const wrongDpi = validateProcessedFile(setJpegDensity(base, 200), preset, 213, 213);
    expect(wrongDpi.pass).toBe(false);
    expect(wrongDpi.reason).toContain('300 DPI');

    const overCap = validateProcessedFile(
      setJpegDensity(padJpegWithComments(base, 30000, 30000), 300),
      preset,
      213,
      213,
    );
    expect(overCap.pass).toBe(false);
    expect(overCap.reason).toContain('Under 30 KB');

    const atCap = validateProcessedFile(
      setJpegDensity(padJpegWithComments(base, 29999, 29999), 300),
      preset,
      213,
      213,
    );
    expect(atCap.pass).toBe(true);
  });

  it('supports 600 DPI presets used by UTIITSL signature uploads', () => {
    const preset = { minBytes: 0, maxBytes: 59999, minKB: 0, maxKB: 60, dpi: 600 };
    const base = makeTestJpeg(500, 200, 60);
    const ok = validateProcessedFile(setJpegDensity(base, 600), preset, 500, 200);
    expect(ok.pass).toBe(true);
    const bad = validateProcessedFile(setJpegDensity(base, 200), preset, 500, 200);
    expect(bad.pass).toBe(false);
    expect(bad.reason).toContain('600 DPI');
  });
});
