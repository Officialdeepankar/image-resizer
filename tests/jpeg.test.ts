import { describe, expect, it } from 'vitest';
import {
  countCommentBytes,
  padJpegWithComments,
  parseJpegStructure,
  readJpegDensity,
  setJpegDensity,
} from '../src/lib/jpeg';
import { JPEG_DPI } from '../src/config';
import { decodeJpeg, makeTestJpeg } from './helpers';

describe('JPEG density header', () => {
  it('sets 200 DPI on an existing JFIF header', () => {
    const original = makeTestJpeg(32, 32);
    const modified = setJpegDensity(original, JPEG_DPI);
    expect(readJpegDensity(modified)).toEqual({ units: 1, xDensity: 200, yDensity: 200 });
  });

  it('inserts a JFIF header with 200 DPI when missing', () => {
    const missingJfif = makeTestJpeg(32, 32);
    missingJfif[2] = 0xff;
    missingJfif[3] = 0xfe;
    missingJfif.fill(0x20, 6, 20);
    expect(readJpegDensity(missingJfif)).toBeNull();

    const updated = setJpegDensity(missingJfif, JPEG_DPI);
    expect(readJpegDensity(updated)).toEqual({ units: 1, xDensity: 200, yDensity: 200 });
    const decoded = decodeJpeg(updated);
    expect(decoded.width).toBe(32);
    expect(decoded.height).toBe(32);
  });
});

describe('JPEG comment padding', () => {
  it('pads to an exact byte count and keeps the image openable with identical pixels', () => {
    const original = makeTestJpeg(140, 60, 90);
    const target = 15000;
    const padded = padJpegWithComments(original, target, 20000);
    expect(padded.length).toBe(target);
    expect(countCommentBytes(padded)).toBe(target - original.length);

    const before = decodeJpeg(original);
    const after = decodeJpeg(padded);
    expect(after.width).toBe(140);
    expect(after.height).toBe(60);
    expect(Buffer.from(after.data).equals(Buffer.from(before.data))).toBe(true);
  });

  it('splits padding across multiple COM segments when more than 65533 bytes are needed', () => {
    const original = makeTestJpeg(16, 16, 50);
    const target = original.length + 70000;
    const padded = padJpegWithComments(original, target, target + 100);
    expect(padded.length).toBe(target);
    const segments = parseJpegStructure(padded).segments.filter((s) => s.marker === 0xfe);
    expect(segments.length).toBe(2);
    for (const segment of segments) {
      expect(segment.length).toBeLessThanOrEqual(0xffff);
    }
    const decoded = decodeJpeg(padded);
    expect(decoded.width).toBe(16);
    expect(decoded.height).toBe(16);
  });

  it('leaves the image unchanged when already at or above the minimum', () => {
    const original = makeTestJpeg(16, 16, 50);
    const padded = padJpegWithComments(original, original.length - 10, 50000);
    expect(Buffer.from(padded).equals(Buffer.from(original))).toBe(true);
  });

  it('rejects padding that would exceed the maximum', () => {
    const original = makeTestJpeg(16, 16, 50);
    expect(() => padJpegWithComments(original, original.length + 100, original.length + 50)).toThrow();
  });

  it('rejects malformed JPEG input', () => {
    expect(() => padJpegWithComments(new Uint8Array([1, 2, 3, 4]), 100, 200)).toThrow();
  });
});
