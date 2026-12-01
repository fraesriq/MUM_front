/**
 * Muestra la FORMA de lo que devuelve cada endpoint del Catálogo MUM (nombres de campos y tipos),
 * sin imprimir valores, secretos ni URLs firmadas. Sirve para contrastar con docs/openapi.yaml.
 *
 * Uso:  1) npm run proxy   (con .env.server completo)   2) npm run diagnostico-api
 */
const PROXY = process.env.PROXY_URL || 'http://localhost:8787';
const tipo = (v) => (v === null ? 'null' : Array.isArray(v) ? `array(${v.length})` : typeof v);

function forma(v, profundidad = 0) {
  if (Array.isArray(v)) return v.length ? { '[0]': forma(v[0], profundidad) } : '(vacío)';
  if (v && typeof v === 'object') {
    if (profundidad >= 2) return '{…}';
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'object' && x !== null ? forma(x, profundidad + 1) : tipo(x)]));
  }
  return tipo(v);
}

async function ver(ruta) {
  try {
    const r = await fetch(`${PROXY}${ruta}`);
    const cuerpo = await r.json().catch(() => null);
    console.log(`\n=== GET ${ruta} → ${r.status}`);
    if (r.ok) console.log(JSON.stringify(forma(cuerpo), null, 2));
    else console.log(cuerpo?.message ?? '(sin mensaje)');
    return r.ok ? cuerpo : null;
  } catch {
    console.log(`\n=== GET ${ruta} → sin conexión con el proxy en ${PROXY}. ¿Está corriendo "npm run proxy"?`);
    return null;
  }
}

const categorias = await ver('/api/v1/categorias');
const slug = Array.isArray(categorias) ? categorias[0]?.slug : null;
console.log('\nSlugs de categoría:', Array.isArray(categorias) ? categorias.map((c) => c.slug).join(', ') : '(no disponible)');
const especies = await ver(`/api/v1/especies${slug ? `?categoria=${encodeURIComponent(slug)}` : ''}`);
if (Array.isArray(especies) && especies[0]?.slug) await ver(`/api/v1/especies/${especies[0].slug}`);
const lugares = await ver('/api/v1/lugares');
if (Array.isArray(lugares) && lugares[0]?.slug) await ver(`/api/v1/lugares/${lugares[0].slug}`);
await ver('/api/v1/galeria?page=1&limit=5');
await ver('/api/v1/contenidos/aprobados?seccion=inicio&page=1&limit=5');
console.log('\nListo. Pega esta salida en el chat (no contiene secretos ni enlaces firmados).');
