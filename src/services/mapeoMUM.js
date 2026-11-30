/**
 * Traductor entre la API del Catálogo MUM (v1) y la forma que esperan las vistas.
 * Si la API cambia un nombre de campo, se corrige AQUÍ y ninguna página se toca.
 *
 * Campos confirmados en la documentación: categorias, archivos/galería y contenidos.
 * Los demás (nombre_cientifico, descripcion, fuentes...) se leen con alternativas hasta
 * contrastar con docs/openapi.yaml; `npm run diagnostico-api` muestra la forma real.
 */
import { CLAVES } from '../utils/categorias';

const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Las listas llegan como arreglo simple; /contenidos/aprobados y /galeria pueden venir como { items }. */
export const listaDe = (r) => (Array.isArray(r) ? r : Array.isArray(r?.items) ? r.items : []);

/**
 * Relaciona cada categoría del sitio (aves, fauna, flora) con el SLUG real de la API.
 * `preferencia` permite fijarlo en territorio.categoriasApi; si no, se busca por nombre.
 */
export function resolverCategorias(categoriasApi, preferencia = {}) {
  const lista = listaDe(categoriasApi);
  const patrones = { aves: /\bave/i, fauna: /fauna|anfibi|pez|peces|insect|mam[ií]fer|reptil/i, flora: /flora|planta|arbol|árbol|vegeta/i };
  const resultado = {};
  for (const clave of CLAVES) {
    if (preferencia[clave]) {
      resultado[clave] = preferencia[clave];
      continue;
    }
    const hallada = lista.find((c) => patrones[clave].test(`${c.slug ?? ''} ${c.nombre ?? ''}`));
    if (hallada?.slug) resultado[clave] = hallada.slug;
  }
  return resultado;
}

/** Archivo de la API -> foto del sitio. La URL es firmada y temporal: se guarda cuándo vence. */
export function mapArchivo(a) {
  if (!a || !texto(a.url)) return null;
  const vence = Number(a.url_expires_in);
  return {
    id: a.id_archivo != null ? String(a.id_archivo) : undefined,
    url: a.url,
    alt: texto(a.texto_alt) ?? texto(a.titulo) ?? '',
    credito: texto(a.credito),
    titulo: texto(a.titulo),
    portada: Boolean(a.es_portada_ficha || a.es_portada_lugar),
    orden: Number.isFinite(Number(a.orden_carrusel)) ? Number(a.orden_carrusel) : 999,
    urlVence: Number.isFinite(vence) && vence > 0 ? Date.now() + vence * 1000 : null,
    tipo: /video/i.test(a.tipo ?? a.tipo_archivo ?? a.mime_type ?? '') ? 'video' : 'foto',
    estado: 'aprobado',
  };
}

const fotosDe = (archivos) =>
  listaDe(archivos)
    .map(mapArchivo)
    .filter((f) => f && f.tipo === 'foto')
    .sort((a, b) => Number(b.portada) - Number(a.portada) || a.orden - b.orden);

const fuenteDe = (o) => {
  const f = o.fuentes ?? o.fuente;
  if (Array.isArray(f)) return f.map((x) => texto(x?.titulo ?? x?.nombre ?? x)).filter(Boolean).join(' · ') || null;
  return texto(f?.titulo ?? f);
};

export function mapEspecie(o, categoria) {
  if (!o?.slug) return null;
  const fotos = fotosDe(o.archivos);
  return {
    id: o.slug,
    categoria,
    nombreComun: texto(o.nombre_comun),
    nombreCientifico: texto(o.nombre_cientifico),
    descripcion: texto(o.descripcion),
    atributos: [],
    fuente: fuenteDe(o),
    foto: fotos[0] ?? null,
    fotos,
    estado: 'aprobado',
    destacada: false,
    lugares: [],
  };
}

const coordenada = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

export function mapLugar(o, indice = 0) {
  if (!o?.slug) return null;
  const lat = coordenada(o.latitud);
  const lng = coordenada(o.longitud);
  // Sin coordenadas confirmadas la API entrega null: nunca se inventa un punto ni se dibuja en (0,0).
  const confirmada = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
  const fotos = fotosDe(o.archivos);
  return {
    id: o.slug,
    orden: Number.isFinite(Number(o.orden)) ? Number(o.orden) : indice + 1,
    nombre: texto(o.nombre),
    descripcion: texto(o.descripcion),
    posicionPlano: null, // la API no trae posiciones sobre el plano ilustrativo
    ubicacion: confirmada ? { lat, lng, url: texto(o.url_mapa) ?? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}` } : null,
    plano: null,
    fotos,
    estado: 'aprobado',
  };
}

export function mapContenido(o) {
  if (!o || !texto(o.titulo)) return null;
  return { id: o.id_contenido, seccion: texto(o.seccion), titulo: o.titulo.trim(), texto: texto(o.texto), orden: Number(o.orden) || 0 };
}

/** /galeria devuelve medios; las fotos van al mosaico y el primer video (si hay) al reproductor. */
export function mapGaleria(respuesta) {
  const items = listaDe(respuesta).map(mapArchivo).filter(Boolean);
  const fotos = items.filter((m) => m.tipo === 'foto').sort((a, b) => a.orden - b.orden);
  const video = items.find((m) => m.tipo === 'video');
  return { fotos, video: video ? { src: video.url, titulo: video.titulo ?? video.alt, urlVence: video.urlVence } : null };
}
