import { padJpegWithComments, setJpegDensity } from './jpeg';

export type JpegEncoder = (quality: number) => Promise<Uint8Array> | Uint8Array;

export interface QualitySearchOptions {
  minBytes: number;
  maxBytes: number;
  dpi: number;
  iterations?: number;
  minQuality?: number;
}

export interface QualitySearchResult {
  bytes: Uint8Array;
  quality: number;
  padded: boolean;
  attempts: number;
}

export class QualitySearchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QualitySearchError';
  }
}

export async function findBestJpegQuality(
  encode: JpegEncoder,
  options: QualitySearchOptions,
): Promise<QualitySearchResult> {
  const iterations = options.iterations ?? 10;
  if (options.minBytes > options.maxBytes || options.minBytes < 0) {
    throw new QualitySearchError('Invalid size bounds for quality search');
  }
  if (!Number.isInteger(iterations) || iterations < 1) {
    throw new QualitySearchError('Iterations must be a positive integer');
  }
  const minQuality = options.minQuality ?? 0;
  if (!Number.isFinite(minQuality) || minQuality < 0 || minQuality >= 1) {
    throw new QualitySearchError('Minimum quality must be between 0 (inclusive) and 1 (exclusive)');
  }
  let attempts = 0;

  const encodeAt = async (quality: number): Promise<Uint8Array> => {
    attempts += 1;
    const raw = await encode(quality);
    return setJpegDensity(raw, options.dpi);
  };

  const top = await encodeAt(1);
  if (top.length <= options.maxBytes) {
    const padded = top.length < options.minBytes;
    return {
      bytes: padded
        ? padJpegWithComments(top, options.minBytes, options.maxBytes)
        : top,
      quality: 1,
      padded,
      attempts,
    };
  }

  let low = minQuality;
  let high = 1;
  let best: { quality: number; bytes: Uint8Array } | null = null;

  for (let i = 0; i < iterations; i += 1) {
    const mid = (low + high) / 2;
    const candidate = await encodeAt(mid);
    if (candidate.length <= options.maxBytes) {
      best = { quality: mid, bytes: candidate };
      low = mid;
    } else {
      high = mid;
    }
  }

  if (!best) {
    throw new QualitySearchError(
      minQuality > 0
        ? `Could not get the JPEG under the maximum size limit at or above ${Math.round(minQuality * 100)}% quality.`
        : 'Could not get the JPEG under the maximum size limit even at the lowest quality.',
    );
  }

  const padded = best.bytes.length < options.minBytes;
  return {
    bytes: padded
      ? padJpegWithComments(best.bytes, options.minBytes, options.maxBytes)
      : best.bytes,
    quality: best.quality,
    padded,
    attempts,
  };
}
