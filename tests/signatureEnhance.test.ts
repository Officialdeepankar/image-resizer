import { describe, expect, it } from 'vitest';
import { darkenInkPixels, enhanceSignaturePixels, grayscalePixels } from '../src/lib/signatureEnhance';

function lumaAt(data: Uint8ClampedArray, index: number): number {
  return 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
}

function makeShadowedSignature(width: number, height: number): {
  data: Uint8ClampedArray;
  strokeMask: Uint8Array;
} {
  const data = new Uint8ClampedArray(width * height * 4);
  const strokeMask = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const p = y * width + x;
      const shadow = 165 + (x / (width - 1)) * 55;
      const texture = ((x * 13 + y * 7) % 7) - 3;
      const curveCenter = 55 + (x / width) * (height - 110) + 14 * Math.sin(x / 22);
      const strokeThickness = 2.2 + 0.9 * Math.sin(x / 17);
      const onStroke =
        (x > 20 && x < width - 20 && Math.abs(y - curveCenter) < strokeThickness) ||
        (Math.abs(x - width * 0.35) < 2.4 && y > height * 0.2 && y < height * 0.85);
      if (onStroke) {
        strokeMask[p] = 1;
        data[i] = 48;
        data[i + 1] = 56;
        data[i + 2] = 88;
      } else {
        data[i] = shadow - 4 + texture;
        data[i + 1] = shadow - 2 + texture;
        data[i + 2] = shadow + texture;
      }
      data[i + 3] = 255;
    }
  }
  return { data, strokeMask };
}

describe('enhanceSignaturePixels', () => {
  it('turns shadowed grey paper near-white and keeps pen strokes dark and tinted', () => {
    const width = 360;
    const height = 180;
    const { data, strokeMask } = makeShadowedSignature(width, height);
    const leftPaperBefore = lumaAt(data, (90 * width + 15) * 4);
    expect(leftPaperBefore).toBeLessThan(180);

    const out = enhanceSignaturePixels(data, width, height);
    expect(out).toBe(data);

    let paperLumaSum = 0;
    let paperCount = 0;
    let inkLumaSum = 0;
    let inkCount = 0;
    let inkR = 0;
    let inkB = 0;
    let leftPaperSum = 0;
    let leftPaperCount = 0;

    for (let p = 0; p < width * height; p += 1) {
      const i = p * 4;
      expect(out[i + 3]).toBe(255);
      if (strokeMask[p] === 1) {
        inkLumaSum += lumaAt(out, i);
        inkR += out[i];
        inkB += out[i + 2];
        inkCount += 1;
      } else {
        paperLumaSum += lumaAt(out, i);
        paperCount += 1;
        if (p % width < 60) {
          leftPaperSum += lumaAt(out, i);
          leftPaperCount += 1;
        }
      }
    }

    const paperMean = paperLumaSum / paperCount;
    const leftPaperMean = leftPaperSum / leftPaperCount;
    const inkMean = inkLumaSum / inkCount;

    expect(paperMean).toBeGreaterThan(240);
    expect(leftPaperMean).toBeGreaterThan(235);
    expect(inkMean).toBeLessThan(95);
    expect(paperMean - inkMean).toBeGreaterThan(150);
    expect(inkB / inkCount).toBeGreaterThanOrEqual(inkR / inkCount);
  });

  it('composites transparent pixels over white and sets alpha to 255', () => {
    const width = 80;
    const height = 80;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 20; y < 60; y += 1) {
      for (let x = 20; x < 60; x += 1) {
        const i = (y * width + x) * 4;
        data[i] = 40;
        data[i + 1] = 45;
        data[i + 2] = 60;
        data[i + 3] = 255;
      }
    }
    enhanceSignaturePixels(data, width, height);

    const corner = 0;
    expect(data[corner]).toBe(255);
    expect(data[corner + 1]).toBe(255);
    expect(data[corner + 2]).toBe(255);
    expect(data[corner + 3]).toBe(255);

    const center = (40 * width + 40) * 4;
    expect(lumaAt(data, center)).toBeLessThan(80);
  });

  it('rejects invalid dimensions and undersized buffers', () => {
    const buffer = new Uint8ClampedArray(4 * 4 * 4);
    expect(() => enhanceSignaturePixels(buffer, 0, 4)).toThrow(Error);
    expect(() => enhanceSignaturePixels(buffer, 4, -1)).toThrow(Error);
    expect(() => enhanceSignaturePixels(buffer, 4.5, 4)).toThrow(Error);
    expect(() => enhanceSignaturePixels(new Uint8ClampedArray(10), 4, 4)).toThrow(Error);
  });

  it('darkenInkPixels boosts anti-aliased grey strokes darker while snapping paper to pure white', () => {
    const data = new Uint8ClampedArray([
      255, 255, 255, 255,
      240, 240, 240, 255,
      200, 204, 212, 255,
      150, 152, 160, 255,
      20, 25, 50, 255,
    ]);
    darkenInkPixels(data);

    expect(Array.from(data.subarray(0, 4))).toEqual([255, 255, 255, 255]);
    expect(Array.from(data.subarray(4, 8))).toEqual([255, 255, 255, 255]);
    const strokeMid = lumaAt(data, 8);
    expect(strokeMid).toBeLessThan(200);
    expect(data[10]).toBeGreaterThan(data[8]);
    const strokeDark = lumaAt(data, 12);
    expect(strokeDark).toBeLessThan(150);
    expect(data[16]).toBeLessThanOrEqual(20);
    expect(() => darkenInkPixels(new Uint8ClampedArray([50, 50, 50, 255]), 0)).toThrow(Error);
  });

  it('grayscalePixels converts colour to neutral luma and composites alpha over white', () => {
    const data = new Uint8ClampedArray([
      200, 40, 30, 255,
      10, 250, 20, 255,
      100, 150, 200, 128,
      20, 30, 40, 0,
    ]);
    grayscalePixels(data);
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(data[i + 1]);
      expect(data[i + 1]).toBe(data[i + 2]);
      expect(data[i + 3]).toBe(255);
    }
    expect(data[0]).toBe(Math.round(0.299 * 200 + 0.587 * 40 + 0.114 * 30));
    expect(data[4]).toBe(Math.round(0.299 * 10 + 0.587 * 250 + 0.114 * 20));
    expect(data[12]).toBe(255);
    expect(data[13]).toBe(255);
    expect(data[14]).toBe(255);
  });
});
