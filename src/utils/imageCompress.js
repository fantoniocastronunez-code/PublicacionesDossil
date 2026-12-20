/**
 * Comprime imágenes en el navegador antes de subirlas a Firebase Storage.
 * Reduce drásticamente el consumo de almacenamiento (típicamente 70-85%)
 * y acelera la carga del catálogo sin perder nitidez visual.
 *
 * - Redimensiona manteniendo proporción si excede `maxDimension` (def: 1600px).
 * - Exporta como JPEG calidad 0.82 (o WebP si el original ya es WebP).
 * - Ignora PDFs u otros archivos no-imagen.
 * - Si la compresión falla o el archivo resultante es más pesado, devuelve el original.
 */
export async function compressImageFile(file, { maxDimension = 1600, quality = 0.82 } = {}) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    return file;
  }

  // No recomprimir GIF (puede perder animación) ni SVG
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  // Si ya es muy liviana (< 220 KB), no vale la pena recomprimirla
  if (file.size > 0 && file.size < 220 * 1024) {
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

    // Fondo blanco para PNG transparentes convertidos a JPEG
    const outputType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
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
    const ext = outputType === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn('No se pudo comprimir la imagen, se subirá original:', err);
    return file;
  }
}
