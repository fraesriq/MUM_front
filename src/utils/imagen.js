/**
 * Reduce fotos pesadas antes de subirlas (RNF de rendimiento: hay originales de casi 9 MB).
 * Lleva el lado mayor a `maxLado` px y convierte a WebP. Si el resultado no es más
 * liviano, devuelve el original. Formatos que no son JPG/PNG/WebP se suben tal cual.
 */
export async function optimizarImagen(archivo, { maxLado = 2400, calidad = 0.85, umbral = 1.5 * 1024 * 1024 } = {}) {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type) || typeof createImageBitmap !== 'function') return archivo;

  const mapa = await createImageBitmap(archivo);
  const escala = Math.min(1, maxLado / Math.max(mapa.width, mapa.height));
  if (escala === 1 && archivo.size <= umbral) {
    mapa.close();
    return archivo;
  }

  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(mapa.width * escala);
  lienzo.height = Math.round(mapa.height * escala);
  lienzo.getContext('2d').drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  mapa.close();

  const blob = await new Promise((resolve) => lienzo.toBlob(resolve, 'image/webp', calidad));
  if (!blob || blob.type !== 'image/webp' || blob.size >= archivo.size) return archivo;
  const nombre = archivo.name.replace(/\.[^.]+$/, '') + '.webp';
  return new File([blob], nombre, { type: 'image/webp', lastModified: Date.now() });
}

export const formatoTamano = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** "garza-grande_01.jpg" -> "Garza grande 01" */
export const tituloDesdeNombre = (nombre) => {
  const base = nombre.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
};
