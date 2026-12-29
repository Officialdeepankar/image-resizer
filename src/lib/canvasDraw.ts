import { darkenInkPixels, enhanceSignaturePixels, grayscalePixels } from './signatureEnhance';

function configureSmoothing(context: CanvasRenderingContext2D): void {
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
}

function applyPixelOp(canvas: HTMLCanvasElement, op: (data: Uint8ClampedArray) => void): void {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  op(imageData.data);
  context.putImageData(imageData, 0, 0);
}

export function applyCanvasSignatureCleanup(canvas: HTMLCanvasElement): void {
  applyPixelOp(canvas, (data) => enhanceSignaturePixels(data, canvas.width, canvas.height));
}

export function applySignatureInkBoost(canvas: HTMLCanvasElement): void {
  applyPixelOp(canvas, (data) => darkenInkPixels(data));
}

export function applyGrayscale(canvas: HTMLCanvasElement): void {
  applyPixelOp(canvas, (data) => grayscalePixels(data));
}

export function steppedDrawImage(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): void {
  let currentSource: CanvasImageSource = source;
  let currentWidth = Math.max(1, Math.round(sourceWidth));
  let currentHeight = Math.max(1, Math.round(sourceHeight));
  let bufferA: HTMLCanvasElement | null = null;
  let bufferB: HTMLCanvasElement | null = null;
  let nextIsA = true;

  while (currentWidth > targetWidth || currentHeight > targetHeight) {
    const nextWidth = Math.max(targetWidth, Math.round(currentWidth / 2));
    const nextHeight = Math.max(targetHeight, Math.round(currentHeight / 2));
    if (nextWidth === currentWidth && nextHeight === currentHeight) break;

    let temp: HTMLCanvasElement;
    if (nextIsA) {
      if (!bufferA) bufferA = document.createElement('canvas');
      temp = bufferA;
    } else {
      if (!bufferB) bufferB = document.createElement('canvas');
      temp = bufferB;
    }
    nextIsA = !nextIsA;

    temp.width = nextWidth;
    temp.height = nextHeight;
    const tempContext = temp.getContext('2d');
    if (!tempContext) throw new Error('Canvas is not available in this browser.');
    tempContext.fillStyle = '#ffffff';
    tempContext.fillRect(0, 0, nextWidth, nextHeight);
    configureSmoothing(tempContext);
    tempContext.drawImage(currentSource, 0, 0, currentWidth, currentHeight, 0, 0, nextWidth, nextHeight);

    currentSource = temp;
    currentWidth = nextWidth;
    currentHeight = nextHeight;
  }

  configureSmoothing(context);
  context.drawImage(currentSource, 0, 0, currentWidth, currentHeight, 0, 0, targetWidth, targetHeight);
}

export function createSignatureCleanBase(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
): HTMLCanvasElement {
  const sw = Math.max(1, Math.round(sourceWidth));
  const sh = Math.max(1, Math.round(sourceHeight));
  const cleanBase = document.createElement('canvas');
  cleanBase.width = sw;
  cleanBase.height = sh;
  const baseContext = cleanBase.getContext('2d');
  if (!baseContext) throw new Error('Canvas is not available in this browser.');
  baseContext.fillStyle = '#ffffff';
  baseContext.fillRect(0, 0, sw, sh);
  steppedDrawImage(baseContext, source, sw, sh, sw, sh);
  applyCanvasSignatureCleanup(cleanBase);
  return cleanBase;
}

export function drawPreparedImageCanvas(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  enhanceSignature = false,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetWidth));
  canvas.height = Math.max(1, Math.round(targetHeight));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (enhanceSignature) {
    const cleanBase = createSignatureCleanBase(source, sourceWidth, sourceHeight);
    steppedDrawImage(context, cleanBase, cleanBase.width, cleanBase.height, canvas.width, canvas.height);
    applySignatureInkBoost(canvas);
    return canvas;
  }

  steppedDrawImage(
    context,
    source,
    Math.max(1, Math.round(sourceWidth)),
    Math.max(1, Math.round(sourceHeight)),
    canvas.width,
    canvas.height,
  );
  return canvas;
}
