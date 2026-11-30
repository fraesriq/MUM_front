/**
 * Proxy de lectura hacia la API del Catálogo MUM (v1).
 *
 * Por qué existe: la API autentica APLICACIONES con client_credentials (id + secreto) y su
 * documentación indica que una web debe usar un backend intermediario. El navegador nunca
 * debe ver el secreto. Este servicio guarda las credenciales, pide el token, lo reutiliza
 * (dura 900 s) y reenvía SOLO lecturas públicas permitidas.
 *
 * Sin dependencias: usa solo módulos de Node (>= 20.6).
 */
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const SLUG = '(?!gestion$)[a-z0-9]+(?:-[a-z0-9]+)*';
/** Lista cerrada de rutas de LECTURA (catalog:read). Nada de gestión, archivos ni coordenadas. */
export const RUTAS_PERMITIDAS = [
  /^\/api\/v1\/categorias$/,
  /^\/api\/v1\/fuentes(\/\d+)?$/,
  /^\/api\/v1\/especies$/,
  new RegExp(`^/api/v1/especies/${SLUG}$`),
  /^\/api\/v1\/lugares$/,
  new RegExp(`^/api/v1/lugares/${SLUG}$`),
  /^\/api\/v1\/galeria(\/\d+)?$/,
  /^\/api\/v1\/contenidos\/aprobados$/,
  /^\/api\/v1\/regiones$/,
  /^\/api\/v1\/regiones\/\d+\/provincias$/,
  /^\/api\/v1\/provincias\/\d+\/comunas$/,
];
const PARAMETROS = ['categoria', 'seccion', 'page', 'limit'];
const VALOR_SEGURO = /^[a-z0-9_-]{1,60}$/i;
const ENTERO_1_A_100 = /^(?:[1-9]|[1-9]\d|100)$/; // page y limit: la API limita limit a 100
/** Respuestas con URLs firmadas y temporales: nunca deben quedar en caché del navegador ni de un CDN. */
const SIN_CACHE = [/^\/api\/v1\/galeria(\/\d+)?$/, /^\/api\/v1\/(especies|lugares)\/[^/]+$/];

class ErrorHttp extends Error {
  constructor(estado, mensaje, retryAfter) {
    super(mensaje);
    this.estado = estado;
    this.retryAfter = retryAfter;
  }
}

async function conTiempo(fetchImpl, url, opciones, ms) {
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ms);
  try {
    return await fetchImpl(url, { ...opciones, signal: control.signal, redirect: 'error' });
  } catch (e) {
    if (e.name === 'AbortError') throw new ErrorHttp(504, 'La API tardó demasiado en responder.');
    throw new ErrorHttp(502, 'No se pudo conectar con la API.');
  } finally {
    clearTimeout(t);
  }
}

function crearGestorToken({ origin, id, secret, fetchImpl, timeoutMs }) {
  let token = null;
  let vence = 0;
  let pendiente = null;

  async function emitir() {
    const r = await conTiempo(
      fetchImpl,
      `${origin}/oauth/token`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials&scope=catalog%3Aread',
      },
      timeoutMs,
    );
    if (r.status === 429) {
      const espera = Number(r.headers.get('retry-after'));
      throw new ErrorHttp(503, 'La API limitó la emisión de tokens. Reintenta en un momento.', Number.isFinite(espera) && espera > 0 ? espera : 30);
    }
    if (!r.ok) throw new ErrorHttp(502, 'No se pudo autenticar la aplicación ante la API.');
    const datos = await r.json().catch(() => ({}));
    if (!datos.access_token) throw new ErrorHttp(502, 'La API no entregó un token.');
    token = datos.access_token;
    // Se renueva 60 s antes del vencimiento anunciado.
    vence = Date.now() + Math.max(30, (Number(datos.expires_in) || 900) - 60) * 1000;
  }

  return {
    async obtener(forzar = false) {
      if (!forzar && token && Date.now() < vence) return token;
      if (!pendiente) pendiente = emitir().finally(() => { pendiente = null; });
      await pendiente;
      return token;
    },
  };
}

export function crearServidor(config, fetchImpl = fetch) {
  const { origin, id, secret, timeoutMs = 8000 } = config;
  if (!origin || !id || !secret) {
    throw new Error('Faltan MUM_API_URL, MUM_ID_CLIENTE o MUM_API_SECRET (ver .env.example).');
  }
  const base = origin.replace(/\/$/, '');
  const tokens = crearGestorToken({ origin: base, id, secret, fetchImpl, timeoutMs });

  const responder = (res, estado, cuerpo, extra = {}) => {
    res.writeHead(estado, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    });
    res.end(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo));
  };

  async function pedir(ruta, consulta, forzarToken) {
    const token = await tokens.obtener(forzarToken);
    return conTiempo(fetchImpl, `${base}${ruta}${consulta}`, { headers: { 'X-Application-Token': token, Accept: 'application/json' } }, timeoutMs);
  }

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/bff/health') return responder(res, 200, { status: 'ok' });
      if (req.method !== 'GET' && req.method !== 'HEAD') return responder(res, 405, { message: 'Método no permitido.' }, { Allow: 'GET, HEAD' });
      if (!RUTAS_PERMITIDAS.some((r) => r.test(url.pathname))) return responder(res, 404, { message: 'Ruta no disponible.' });

      const q = new URLSearchParams();
      for (const nombre of PARAMETROS) {
        const valor = url.searchParams.get(nombre);
        if (valor === null) continue;
        const valido = nombre === 'page' || nombre === 'limit' ? ENTERO_1_A_100.test(valor) || (nombre === 'page' && /^[1-9]\d{0,5}$/.test(valor)) : VALOR_SEGURO.test(valor);
        if (!valido) return responder(res, 400, { message: `Parámetro inválido: ${nombre}.` });
        q.set(nombre, valor);
      }
      const consulta = q.toString() ? `?${q}` : '';

      let r = await pedir(url.pathname, consulta, false);
      if (r.status === 401) r = await pedir(url.pathname, consulta, true); // una sola renovación, nunca en bucle
      if (r.status === 429) {
        const espera = Number(r.headers.get('retry-after'));
        return responder(res, 429, { message: 'La API está limitando solicitudes. Reintenta en un momento.' }, { 'Retry-After': String(Number.isFinite(espera) && espera > 0 ? espera : 10) });
      }

      const texto = await r.text();
      const cache = SIN_CACHE.some((x) => x.test(url.pathname)) ? 'no-store' : 'public, max-age=30';
      return responder(res, r.status, texto || '{}', r.ok ? { 'Cache-Control': cache } : {});
    } catch (e) {
      if (e instanceof ErrorHttp) return responder(res, e.estado, { message: e.message }, e.retryAfter ? { 'Retry-After': String(e.retryAfter) } : {});
      return responder(res, 500, { message: 'Error interno del proxy.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const usaNombresLocales = process.env.MUM_ID_CLIENTE !== undefined || process.env.MUM_API_SECRET !== undefined;
  const config = {
    origin: process.env.MUM_API_URL,
    id: usaNombresLocales ? process.env.MUM_ID_CLIENTE : process.env.MUM_CLIENT_ID,
    secret: usaNombresLocales ? process.env.MUM_API_SECRET : process.env.MUM_CLIENT_SECRET,
    timeoutMs: Number(process.env.MUM_TIMEOUT_MS) || 8000,
  };
  const puerto = Number(process.env.PORT) || 8787;
  crearServidor(config).listen(puerto, () => console.log(`Proxy MUM escuchando en http://localhost:${puerto}`));
}
