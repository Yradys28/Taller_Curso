function cargarImagen(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer el archivo de imagen seleccionado.'));
    };
    img.src = url;
  });
}

export async function redimensionarImagenAJpeg(
  file,
  { maxLado = 1280, calidad = 0.78 } = {}
) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido.');
  }

  const img = await cargarImagen(file);
  const { naturalWidth: w, naturalHeight: h } = img;
  const escala = Math.min(1, maxLado / Math.max(w, h));
  const ancho = Math.max(1, Math.round(w * escala));
  const alto = Math.max(1, Math.round(h * escala));

  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('El navegador no soporta compresión con canvas.');
  }

  // Fondo blanco para evitar transparencias negras al convertir PNG/WebP a JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(img, 0, 0, ancho, alto);

  const dataUrl = canvas.toDataURL('image/jpeg', calidad);
  return { dataUrl, width: ancho, height: alto };
}
