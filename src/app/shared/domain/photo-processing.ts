/** Foto lista para enviar: JPEG re-codificado (sin EXIF/GPS) y reducido. */
export interface ProcessedPhoto {
  readonly base64: string;
  readonly sizeBytes: number;
  readonly previewUrl: string;
}

const MAX_PHOTO_DIMENSION = 1600;
const JPEG_QUALITY = 0.8;

export async function processPhoto(file: File): Promise<ProcessedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo elegido no es una imagen.');
  }
  const dataUrl = await readAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const scale = Math.min(
    1,
    MAX_PHOTO_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Tu navegador no permite procesar la imagen.');
  }
  context.drawImage(image, 0, 0, width, height);
  const previewUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const base64 = previewUrl.split(',')[1] ?? '';
  if (!base64) {
    throw new Error('No se pudo preparar la imagen.');
  }
  const sizeBytes = Math.ceil((base64.length * 3) / 4);
  return { base64, sizeBytes, previewUrl };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Formato de imagen no soportado.'));
    image.src = dataUrl;
  });
}
