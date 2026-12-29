import { ACCEPTED_EXTENSIONS, ACCEPTED_MIME_TYPES } from '../config';

export function getUnsupportedFileMessage(file: File): string | null {
  const name = file.name.toLowerCase();
  const hasAcceptedExtension = ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasAcceptedMime = (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);

  if (hasAcceptedMime || (file.type === '' && hasAcceptedExtension)) {
    return null;
  }
  const describedType = file.type || (name.includes('.') ? name.slice(name.lastIndexOf('.')) : 'unknown type');
  return `Unsupported file (${describedType}). Please choose a JPG or PNG image.`;
}

export interface PreparedImage {
  src: string;
  width: number;
  height: number;
  cleanup: () => void;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image could not be opened. Please try another file.'));
    image.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not read the image.'))),
      type,
    );
  });
}

export async function prepareImageForCropper(file: File): Promise<PreparedImage> {
  const message = getUnsupportedFileMessage(file);
  if (message) throw new Error(message);

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available in this browser.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0);
      bitmap.close();

      const blob = await canvasToBlob(canvas, 'image/png');
      const src = URL.createObjectURL(blob);
      try {
        const image = await loadImageElement(src);
        return {
          src,
          width: image.naturalWidth,
          height: image.naturalHeight,
          cleanup: () => URL.revokeObjectURL(src),
        };
      } catch (error) {
        URL.revokeObjectURL(src);
        throw error;
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('Unsupported file')) throw error;
    }
  }

  const src = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(src);
    image.style.imageOrientation = 'from-image';
    return {
      src,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(src),
    };
  } catch (error) {
    URL.revokeObjectURL(src);
    throw error;
  }
}

export async function verifyDecodedDimensions(
  bytes: Uint8Array,
  expectedWidth: number,
  expectedHeight: number,
): Promise<{ ok: boolean; reason?: string }> {
  const blob = new Blob([bytes as BlobPart], { type: 'image/jpeg' });
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      const ok = bitmap.width === expectedWidth && bitmap.height === expectedHeight;
      bitmap.close();
      return ok
        ? { ok: true }
        : { ok: false, reason: 'Saved JPG decoded to the wrong pixel dimensions.' };
    } catch {
      return { ok: false, reason: 'Saved JPG could not be opened by the browser.' };
    }
  }

  const src = URL.createObjectURL(blob);
  try {
    const image = await loadImageElement(src);
    const ok = image.naturalWidth === expectedWidth && image.naturalHeight === expectedHeight;
    return ok
      ? { ok: true }
      : { ok: false, reason: 'Saved JPG decoded to the wrong pixel dimensions.' };
  } catch {
    return { ok: false, reason: 'Saved JPG could not be opened by the browser.' };
  } finally {
    URL.revokeObjectURL(src);
  }
}
