/**
 * Client-side HTML5 Canvas image compression utility for LendSwift document uploads.
 * Only compresses JPG/PNG images; PDFs are returned untouched.
 */

const MAX_IMAGE_WIDTH = 1200;
const INITIAL_QUALITY = 0.7;
const MIN_QUALITY = 0.3;
const QUALITY_STEP = 0.1;
const TARGET_MAX_BYTES = 2 * 1024 * 1024;

/**
 * Loads an image File/Blob into an HTMLImageElement without blocking the UI thread.
 *
 * @param {File|Blob} file
 * @returns {Promise<HTMLImageElement>}
 */
function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image for compression'));
    };

    img.src = objectUrl;
  });
}

/**
 * Renders a canvas to a JPEG Blob at the requested quality.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} quality
 * @returns {Promise<Blob>}
 */
function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas JPEG compression failed'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality,
    );
  });
}

/**
 * Recursively compresses a canvas as JPEG, stepping down quality from 0.7 to 0.3
 * until the resulting blob is under 2MB.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {number} quality
 * @returns {Promise<{ blob: Blob, quality: number }>}
 */
async function compressRecursively(canvas, quality) {
  const roundedQuality = Math.round(quality * 10) / 10;
  const blob = await canvasToJpegBlob(canvas, roundedQuality);

  if (blob.size < TARGET_MAX_BYTES || roundedQuality <= MIN_QUALITY) {
    return { blob, quality: roundedQuality };
  }

  return compressRecursively(canvas, roundedQuality - QUALITY_STEP);
}

/**
 * Compresses JPG/PNG files using HTML5 Canvas (max width 1200px, JPEG quality 0.7 -> 0.3).
 * Never compresses PDFs. Returns original & compressed byte sizes for UI display.
 *
 * @param {File} file
 * @returns {Promise<{
 *   file: File,
 *   originalSize: number,
 *   compressedSize: number,
 *   wasCompressed: boolean,
 *   quality: number|null,
 * }>}
 */
export async function compressImageFile(file) {
  if (!file) {
    throw new Error('No file supplied for compression');
  }

  const isSupportedImage = file.type === 'image/jpeg' || file.type === 'image/png';
  if (!isSupportedImage) {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false,
      quality: null,
    };
  }

  const image = await loadImageElement(file);
  const scale = image.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / image.width : 1;
  const targetWidth = Math.max(1, Math.round(image.width * scale));
  const targetHeight = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      file,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false,
      quality: null,
    };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

  const { blob, quality } = await compressRecursively(canvas, INITIAL_QUALITY);
  const baseName = file.name.replace(/\.[^.]+$/, '');
  const compressedFile = new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });

  return {
    file: compressedFile,
    originalSize: file.size,
    compressedSize: compressedFile.size,
    wasCompressed: true,
    quality,
  };
}

export {
  MAX_IMAGE_WIDTH,
  INITIAL_QUALITY,
  MIN_QUALITY,
  TARGET_MAX_BYTES,
};
