import { encode as encodeJpeg, decode as decodeJpegLib } from 'jpeg-js';
import { padJpegWithComments, setJpegDensity } from '../src/lib/jpeg';
import { JPEG_DPI } from '../src/config';

export function makeTestJpeg(width: number, height: number, quality = 90): Uint8Array {
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      data[i] = (x * 7 + y * 3) % 256;
      data[i + 1] = (y * 5 + x) % 256;
      data[i + 2] = (x * y) % 256;
      data[i + 3] = 255;
    }
  }
  return setJpegDensity(new Uint8Array(encodeJpeg({ data, width, height }, quality).data), JPEG_DPI);
}

export function jpegOfExactSize(base: Uint8Array, targetBytes: number): Uint8Array {
  return padJpegWithComments(base, targetBytes, targetBytes);
}

export function decodeJpeg(bytes: Uint8Array): { width: number; height: number; data: Uint8Array } {
  const decoded = decodeJpegLib(Buffer.from(bytes), { useTArray: true });
  return { width: decoded.width, height: decoded.height, data: decoded.data };
}

export function makeSizeEncoder(min: number, max: number): (quality: number) => Uint8Array {
  const base = makeTestJpeg(16, 16, 50);
  if (base.length > min) {
    throw new Error('Base JPEG larger than requested minimum');
  }
  return (quality: number) => jpegOfExactSize(base, Math.round(min + quality * (max - min)));
}

export function makeSignatureRgba(width: number, height: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const bg = 240 - 28 * (1 - x / Math.max(1, width)) + 5 * Math.sin((x + y) / 37);
      const center = height * (0.35 + 0.25 * Math.sin(x / 48) + 0.2 * (x / Math.max(1, width)));
      const strokeA = Math.abs(y - center) < Math.max(1, width / 320);
      const strokeB =
        x > width * 0.2 &&
        x < width * 0.85 &&
        Math.abs(Math.sin(x / 19) * (height * 0.22) + height * 0.5 - y) < Math.max(1, width / 360);
      const ink = strokeA || strokeB;
      data[i] = ink ? 38 : bg - 3;
      data[i + 1] = ink ? 46 : bg - 1;
      data[i + 2] = ink ? 76 : bg;
      data[i + 3] = 255;
    }
  }
  return data;
}

export function makeSignatureEncoderFactory(
  noiseFallback = false,
): (width: number, height: number) => (quality: number) => Uint8Array {
  const rgbaCache = new Map<string, Uint8ClampedArray>();
  return (width, height) => {
    const key = `${width}x${height}`;
    let rgba = rgbaCache.get(key);
    if (!rgba) {
      rgba = makeSignatureRgba(width, height);
      if (noiseFallback) {
        for (let i = 0; i < rgba.length; i += 4) {
          if (rgba[i] > 150) {
            const grain = ((i * 7919) % 23) - 11;
            rgba[i] = Math.max(0, Math.min(255, rgba[i] + grain));
            rgba[i + 1] = Math.max(0, Math.min(255, rgba[i + 1] + grain));
            rgba[i + 2] = Math.max(0, Math.min(255, rgba[i + 2] + grain));
          }
        }
      }
      rgbaCache.set(key, rgba);
    }
    return (quality: number) => {
      const q = Math.max(1, Math.min(100, Math.round(quality * 100)));
      return new Uint8Array(encodeJpeg({ data: rgba, width, height }, q).data);
    };
  };
}
