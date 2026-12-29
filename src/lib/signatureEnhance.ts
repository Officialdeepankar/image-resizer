const CELL_SIZE_PX = 32;
const MAX_GRID_CELLS = 32;
const BACKGROUND_PERCENTILE = 0.85;
const BLACK_POINT = 0.22;
const WHITE_POINT = 0.9;
const CURVE_GAMMA = 1.25;
const MAX_TINT = 0.75;

function compositeChannelOverWhite(channel: number, alpha: number): number {
  return alpha >= 255 ? channel : (channel * alpha + 255 * (255 - alpha)) / 255;
}

export function enhanceSignaturePixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error('Signature image dimensions must be positive integers.');
  }
  if (data.length < width * height * 4) {
    throw new Error('Signature pixel buffer is smaller than width × height × 4.');
  }

  const pixelCount = width * height;
  const luma = new Float32Array(pixelCount);
  for (let p = 0, i = 0; p < pixelCount; p += 1, i += 4) {
    const alpha = data[i + 3];
    const r = compositeChannelOverWhite(data[i], alpha);
    const g = compositeChannelOverWhite(data[i + 1], alpha);
    const b = compositeChannelOverWhite(data[i + 2], alpha);
    luma[p] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  const cols = Math.max(1, Math.min(MAX_GRID_CELLS, Math.ceil(width / CELL_SIZE_PX)));
  const rows = Math.max(1, Math.min(MAX_GRID_CELLS, Math.ceil(height / CELL_SIZE_PX)));
  const grid = new Float32Array(rows * cols);
  const histogram = new Uint32Array(256);

  for (let r = 0; r < rows; r += 1) {
    const y0 = Math.floor((r * height) / rows);
    const y1 = Math.min(height, Math.max(y0 + 1, Math.floor(((r + 1) * height) / rows)));
    for (let c = 0; c < cols; c += 1) {
      const x0 = Math.floor((c * width) / cols);
      const x1 = Math.min(width, Math.max(x0 + 1, Math.floor(((c + 1) * width) / cols)));
      histogram.fill(0);
      const count = (y1 - y0) * (x1 - x0);
      for (let y = y0; y < y1; y += 1) {
        const rowOffset = y * width;
        for (let x = x0; x < x1; x += 1) {
          const bin = Math.min(255, Math.max(0, Math.round(luma[rowOffset + x])));
          histogram[bin] += 1;
        }
      }
      const target = Math.max(1, Math.ceil(count * BACKGROUND_PERCENTILE));
      let cumulative = 0;
      let percentile = 255;
      for (let bin = 0; bin < 256; bin += 1) {
        cumulative += histogram[bin];
        if (cumulative >= target) {
          percentile = bin;
          break;
        }
      }
      grid[r * cols + c] = percentile;
    }
  }

  const x0Indices = new Int32Array(width);
  const x1Indices = new Int32Array(width);
  const xFractions = new Float32Array(width);
  for (let x = 0; x < width; x += 1) {
    const spacing = width / cols;
    const relative = (x + 0.5 - spacing * 0.5) / spacing;
    const clamped = cols <= 1 ? 0 : Math.min(cols - 1.000001, Math.max(0, relative));
    const idx0 = Math.floor(clamped);
    x0Indices[x] = idx0;
    x1Indices[x] = Math.min(cols - 1, idx0 + 1);
    xFractions[x] = cols <= 1 ? 0 : clamped - idx0;
  }

  for (let y = 0; y < height; y += 1) {
    const cellCenterSpacingY = height / rows;
    const relativeY = (y + 0.5 - cellCenterSpacingY * 0.5) / cellCenterSpacingY;
    const clampedY = rows <= 1 ? 0 : Math.min(rows - 1.000001, Math.max(0, relativeY));
    const y0 = Math.floor(clampedY);
    const y1 = Math.min(rows - 1, y0 + 1);
    const fy = rows <= 1 ? 0 : clampedY - y0;
    const invFy = 1 - fy;
    const rowBase = y * width;
    const row0 = y0 * cols;
    const row1 = y1 * cols;

    for (let x = 0; x < width; x += 1) {
      const fx = xFractions[x];
      const invFx = 1 - fx;
      const x0 = x0Indices[x];
      const x1 = x1Indices[x];
      const top = grid[row0 + x0] * invFx + grid[row0 + x1] * fx;
      const bottom = grid[row1 + x0] * invFx + grid[row1 + x1] * fx;
      const bg = Math.min(255, Math.max(100, top * invFy + bottom * fy));

      const i = (rowBase + x) * 4;
      const alpha = data[i + 3];
      const r = compositeChannelOverWhite(data[i], alpha);
      const g = compositeChannelOverWhite(data[i + 1], alpha);
      const b = compositeChannelOverWhite(data[i + 2], alpha);
      const pixelLuma = luma[rowBase + x];

      const u = Math.min(1, Math.max(0, pixelLuma / Math.max(bg, 1)));
      const norm = (u - BLACK_POINT) / (WHITE_POINT - BLACK_POINT);
      const t = norm <= 0 ? 0 : norm >= 1 ? 1 : Math.pow(norm, CURVE_GAMMA);
      const outLuma = t * 255;
      const tint = Math.min(MAX_TINT, Math.max(0, (1 - t) * MAX_TINT));

      data[i] = Math.min(255, Math.max(0, Math.round(outLuma + (r - pixelLuma) * tint)));
      data[i + 1] = Math.min(255, Math.max(0, Math.round(outLuma + (g - pixelLuma) * tint)));
      data[i + 2] = Math.min(255, Math.max(0, Math.round(outLuma + (b - pixelLuma) * tint)));
      data[i + 3] = 255;
    }
  }

  return data;
}

export function darkenInkPixels(
  data: Uint8ClampedArray,
  gamma = 1.45,
  whiteSnap = 232,
): Uint8ClampedArray {
  if (!Number.isFinite(gamma) || gamma <= 0) {
    throw new Error('Ink boost gamma must be positive.');
  }
  const pixelCount = Math.floor(data.length / 4);
  for (let p = 0, i = 0; p < pixelCount; p += 1, i += 4) {
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    if (luma >= whiteSnap || luma <= 0) {
      if (luma >= whiteSnap) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        data[i + 3] = 255;
      }
      continue;
    }
    const outLuma = 255 * Math.pow(luma / 255, gamma);
    const ratio = outLuma / luma;
    data[i] = Math.min(255, Math.max(0, Math.round(data[i] * ratio)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round(data[i + 1] * ratio)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round(data[i + 2] * ratio)));
  }
  return data;
}

export function grayscalePixels(data: Uint8ClampedArray): Uint8ClampedArray {
  const pixelCount = Math.floor(data.length / 4);
  for (let p = 0, i = 0; p < pixelCount; p += 1, i += 4) {
    const alpha = data[i + 3];
    const r = compositeChannelOverWhite(data[i], alpha);
    const g = compositeChannelOverWhite(data[i + 1], alpha);
    const b = compositeChannelOverWhite(data[i + 2], alpha);
    const luma = Math.min(255, Math.max(0, Math.round(0.299 * r + 0.587 * g + 0.114 * b)));
    data[i] = luma;
    data[i + 1] = luma;
    data[i + 2] = luma;
    data[i + 3] = 255;
  }
  return data;
}
