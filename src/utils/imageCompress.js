/**
 * Comprime imágenes en el navegador antes de subirlas a Firebase Storage.
 * Usa WebP por defecto (ahorra ~50-65% adicional frente a JPEG manteniendo nitidez)
 * y cae automáticamente a JPEG si el navegador no soporta codificación WebP.
 *
 * - Redimensiona manteniendo proporción si excede `maxDimension` (def: 1600px).
 * - Ignora PDFs u otros archivos no-imagen, GIF (animaciones) y SVG.
 * - Si la compresión falla o el archivo resultante es más pesado, devuelve el original.
 */
function supportsWebpEncode(canvas) {
  try {
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export async function compressImageFile(file, { maxDimension = 1600, quality = 0.8 } = {}) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    return file;
  }

  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  // Si ya es WebP muy liviano (< 110 KB), se deja intacto
  if (file.type === 'image/webp' && file.size > 0 && file.size < 110 * 1024) {
    return file;
  }
  // Si es otro formato y ya pesa menos de 90 KB, no vale la pena recomprimirlo
  if (file.size > 0 && file.size < 90 * 1024) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    URL.revokeObjectURL(objectUrl);

    let { width, height } = img;
    if (!width || !height) return file;

    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    const useWebp = supportsWebpEncode(canvas);
    const outputType = useWebp ? 'image/webp' : 'image/jpeg';
    if (outputType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, outputType, quality));
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = (file.name || 'imagen').replace(/\.[^.]+$/, '');
    const ext = useWebp ? 'webp' : 'jpg';
    return new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn('No se pudo comprimir la imagen, se subirá original:', err);
    return file;
  }
}
