/**
 * Capa de datos (RF09 y RF10). Es el ÚNICO archivo que sabe de dónde vienen los datos.
 *
 *  - Por defecto            -> lee los JSON de src/data/<humedal>/ (desarrollo y demo).
 *  - VITE_USAR_API=true     -> consume el Catálogo MUM v1 A TRAVÉS DEL PROXY (server/mum-proxy.js).
 *
 * El navegador nunca recibe el secreto ni pide el token: solo habla con /api/v1 del mismo sitio.
 * Ninguna página ni componente cambia entre un modo y otro.
 */
import { CLAVES } from '../utils/categorias';
import { listaDe, mapContenido, mapEspecie, mapGaleria, mapLugar, resolverCategorias } from './mapeoMUM';

const archivos = import.meta.glob('../data/*/*.json');
const RECURSOS = ['territorio', 'navegacion', 'especies', 'lugares', 'galeria', 'visita', 'app', 'normasVisita'];
const BASE_API = String(import.meta.env.VITE_API_BASE ?? '/api/v1').replace(/\/$/, '');
const TIEMPO_MAXIMO_MS = 8000;
const SLUG_VALIDO = /^(?!gestion$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const modoDatos = import.meta.env.VITE_USAR_API === 'true' ? 'api' : 'json';

/** Error de la API con el estado HTTP, para que la pantalla elija el mensaje (404 ≠ lista vacía). */
export class ErrorApi extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    this.detalles = detalles;
  }
}

/** Humedal activo: ?humedal=demo en la URL, luego VITE_HUMEDAL en .env, luego "mayaca". */
export function humedalActivo() {
  const q = new URLSearchParams(window.location.search).get('humedal');
  return q || import.meta.env.VITE_HUMEDAL || 'mayaca';
}

/**
 * Deja los datos en la forma que esperan las vistas y descarta registros dañados.
 * Un dato mal cargado nunca debe dejar el sitio caído (RF09, RNF08).
 */
export function normalizarDatos(d) {
  const lista = (x) => (Array.isArray(x) ? x : []);
  return {
    territorio: d.territorio,
    navegacion: d.navegacion ?? { enlaces: [] },
    especies: lista(d.especies).filter((e) => e && e.id && e.nombreComun && CLAVES.includes(e.categoria)),
    lugares: lista(d.lugares).filter((l) => l && l.id && l.nombre),
    galeria: { fotos: lista(d.galeria?.fotos), video: d.galeria?.video ?? null },
    visita: d.visita ?? {},
    app: d.app ?? {},
    normasVisita: d.normasVisita ?? null,
    contenidos: { inicio: lista(d.contenidos?.inicio) },
  };
}

/* ---------- Modo JSON ---------- */
async function leerJson(id) {
  const pares = await Promise.all(
    RECURSOS.map(async (recurso) => {
      const cargar = archivos[`../data/${id}/${recurso}.json`];
      if (!cargar) return [recurso, null];
      const modulo = await cargar();
      return [recurso, modulo.default];
    }),
  );
  return Object.fromEntries(pares);
}

async function cargarDesdeJson(id) {
  const d = await leerJson(id);
  if (!d.territorio) throw new Error(`No hay datos para el humedal "${id}".`);
  return normalizarDatos(d);
}

/* ---------- Modo API ---------- */
/** GET al proxy. Devuelve el JSON o lanza ErrorApi con el estado real (nunca confunde error con lista vacía). */
export async function pedir(ruta, params = {}) {
  const consulta = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null)).toString();
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS);
  try {
    const r = await fetch(`${BASE_API}${ruta}${consulta ? `?${consulta}` : ''}`, {
      signal: control.signal,
      credentials: 'omit',
      headers: { Accept: 'application/json' },
    });
    if (!r.ok) {
      const cuerpo = await r.json().catch(() => ({}));
      throw new ErrorApi(r.status, cuerpo?.message || `La API respondió ${r.status} en ${ruta}.`, cuerpo?.details);
    }
    return await r.json();
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    if (error.name === 'AbortError') throw new ErrorApi(504, 'La API tardó demasiado en responder.');
    throw new ErrorApi(0, 'No se pudo conectar con el servidor.');
  } finally {
    clearTimeout(temporizador);
  }
}

/** Recorre todas las páginas de una respuesta { items, total, page, limit }; un arreglo simple se devuelve tal cual. */
export async function traerTodo(ruta, params = {}, maxPaginas = 10) {
  const primera = await pedir(ruta, { ...params, page: 1, limit: 100 });
  if (Array.isArray(primera)) return primera;
  const items = [...listaDe(primera)];
  const paginas = Math.min(Math.ceil((Number(primera?.total) || 0) / (Number(primera?.limit) || 100)), maxPaginas);
  for (let p = 2; p <= paginas; p += 1) items.push(...listaDe(await pedir(ruta, { ...params, page: p, limit: 100 })));
  return items;
}

/** Un recurso opcional que falla no tumba el sitio: se muestra vacío (RNF08). */
const opcional = (promesa, valor) => promesa.catch(() => valor);

async function cargarDesdeApi(id) {
  // Marca, menú, app y visita siguen viniendo de los JSON locales hasta que la API los publique como contenidos.
  const local = await leerJson(id);
  if (!local.territorio) throw new Error(`No hay datos para el humedal "${id}".`);

  const categoriasApi = await pedir('/categorias'); // si esto falla, el sitio no tiene catálogo: se informa
  const slugs = resolverCategorias(categoriasApi, local.territorio.categoriasApi);

  const [porCategoria, lugaresApi, galeriaApi, contenidosApi] = await Promise.all([
    Promise.all(
      Object.entries(slugs).map(async ([clave, slug]) => {
        const lista = await opcional(pedir('/especies', { categoria: slug }), []);
        return listaDe(lista).map((o) => mapEspecie(o, clave));
      }),
    ),
    opcional(pedir('/lugares'), []),
    opcional(traerTodo('/galeria'), []), // hasta 100 por página; la API real ya trae decenas de fotos
    opcional(pedir('/contenidos/aprobados', { seccion: 'inicio', page: 1, limit: 20 }), { items: [] }),
  ]);

  // El listado de lugares puede venir sin fotos (solo el detalle las trae): se completan con el detalle por slug.
  const lugares = await Promise.all(
    listaDe(lugaresApi).map(mapLugar).filter(Boolean).map(async (l) => {
      if (l.fotos?.length) return l;
      const detalle = await opcional(cargarDetalle('lugar', l.id), null);
      return detalle ? { ...l, fotos: detalle.fotos ?? [], descripcion: l.descripcion ?? detalle.descripcion } : l;
    }),
  );

  return normalizarDatos({
    ...local,
    especies: porCategoria.flat().filter(Boolean),
    lugares: lugares.sort((a, b) => a.orden - b.orden),
    galeria: mapGaleria(galeriaApi),
    contenidos: { inicio: listaDe(contenidosApi).map(mapContenido).filter(Boolean).sort((a, b) => a.orden - b.orden) },
  });
}

export function cargarHumedal(id) {
  return modoDatos === 'api' ? cargarDesdeApi(id) : cargarDesdeJson(id);
}

/** Detalle por slug (solo modo API). Un slug inválido o "gestion" es 404 sin llamar a la API. */
export async function cargarDetalle(tipo, slug, { categoria } = {}) {
  if (!SLUG_VALIDO.test(String(slug ?? ''))) throw new ErrorApi(404, 'Ficha no disponible.');
  if (tipo === 'lugar') return mapLugar(await pedir(`/lugares/${slug}`));
  if (tipo === 'especie') return mapEspecie(await pedir(`/especies/${slug}`), categoria);
  throw new Error(`Tipo de ficha desconocido: ${tipo}`);
}
