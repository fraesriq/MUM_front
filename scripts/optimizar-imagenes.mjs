/**
 * Convierte las fotos originales a WebP en varios tamaños (RNF04) y muestra el bloque JSON listo para pegar.
 *
 *   1) Pon las fotos originales (jpg, png, webp) en  fuentes-imagenes/
 *   2) npm i -D sharp          (una sola vez)
 *   3) npm run imagenes
 *
 * Salida: public/img/<nombre>-480.webp, -960.webp, -1600.webp (solo los que quepan en la foto original).
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ORIGEN = 'fuentes-imagenes';
const DESTINO = 'public/img';
const ANCHOS = [480, 960, 1600];
const CALIDAD = 72;
const EXTENSIONES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff']);

const limpio = (texto) =>
  texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

await mkdir(DESTINO, { recursive: true });
const archivos = (await readdir(ORIGEN)).filter((f) => EXTENSIONES.has(path.extname(f).toLowerCase()));
if (archivos.length === 0) {
  console.log(`No hay fotos en ${ORIGEN}/. Copia ahí los originales y vuelve a ejecutar.`);
  process.exit(0);
}

for (const archivo of archivos) {
  const entrada = path.join(ORIGEN, archivo);
  const nombre = limpio(path.parse(archivo).name);
  const meta = await sharp(entrada).rotate().metadata();
  const anchos = ANCHOS.filter((w) => w <= meta.width);
  if (anchos.length === 0) anchos.push(meta.width);

  for (const w of anchos) {
    await sharp(entrada).rotate().resize({ width: w }).webp({ quality: CALIDAD }).toFile(path.join(DESTINO, `${nombre}-${w}.webp`));
  }
  const principal = anchos.includes(960) ? 960 : anchos[anchos.length - 1];
  const bloque = {
    url: `/img/${nombre}-${principal}.webp`,
    srcSet: anchos.map((w) => `/img/${nombre}-${w}.webp ${w}w`).join(', '),
    ancho: principal,
    alto: Math.round((meta.height * principal) / meta.width),
    alt: 'DESCRIBE LO QUE SE VE EN LA FOTO',
    credito: 'AUTOR O FUENTE',
    estado: 'pendiente',
  };
  console.log(`\n${archivo} -> ${anchos.join(', ')} px\n${JSON.stringify(bloque, null, 2)}`);
}
console.log('\nPega cada bloque en el JSON que corresponda (ver docs/IMAGENES.md).');
