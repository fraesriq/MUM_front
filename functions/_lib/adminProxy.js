/**
 * Intermediario del administrador de imágenes.
 *
 * El navegador nunca recibe el secreto de la API: llama a /api/admin/<ruta> y este
 * módulo (Cloudflare Pages Function en producción, middleware de Vite en local)
 * pide un token catalog:write a la API y reenvía la solicitud.
 *
 * Producción: exige el JWT de Cloudflare Access (cabecera Cf-Access-Jwt-Assertion)
 * y lo verifica contra los certificados del equipo. Si Access no está configurado,
 * responde 503: nunca queda abierto por error.
 *
 * Variables (Cloudflare Pages > Settings > Variables, o .env en local):
 *   MUM_API_URL, MUM_ID_CLIENTE, MUM_API_SECRET   cliente con alcance catalog:write
 *   CF_ACCESS_TEAM_DOMAIN  ej. "mum.cloudflareaccess.com" (solo producción)
 *   CF_ACCESS_AUD          "Application Audience (AUD) Tag" de la app de Access
 */

// Solo estas rutas de la API se pueden alcanzar desde el administrador.
const RUTAS_PERMITIDAS = [
  ['GET', /^archivos$/],
  ['GET', /^archivos\/\d+$/],
  ['GET', /^archivos\/\d+\/asociaciones$/],
  ['PUT', /^archivos\/\d+$/],
  ['DELETE', /^archivos\/\d+$/],
  ['POST', /^archivos\/cargas$/],
  ['POST', /^archivos\/cargas\/confirmar$/],
  ['GET', /^categorias$/],
  ['GET', /^especies\/gestion$/],
  ['GET', /^lugares\/gestion$/],
  ['PUT', /^(especies|lugares)\/\d+\/archivos\/\d+$/],
  ['DELETE', /^(especies|lugares)\/\d+\/archivos\/\d+$/],
];
const MAX_CUERPO = 64 * 1024;

const json = (status, cuerpo) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/* ---------- Cloudflare Access ---------- */

const b64urlABytes = (texto) => {
  const base64 = texto.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(texto.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
};
const b64urlAJson = (texto) => JSON.parse(new TextDecoder().decode(b64urlABytes(texto)));

let certificados = { equipo: '', claves: [], vence: 0 };

async function clavesDeAccess(equipo) {
  if (certificados.equipo === equipo && certificados.vence > Date.now()) return certificados.claves;
  const respuesta = await fetch(`https://${equipo}/cdn-cgi/access/certs`);
  if (!respuesta.ok) throw new Error('No se pudieron obtener los certificados de Cloudflare Access.');
  const { keys = [] } = await respuesta.json();
  certificados = { equipo, claves: keys, vence: Date.now() + 10 * 60 * 1000 };
  return keys;
}

/** Devuelve el correo autenticado o null si el JWT de Access no es válido. */
export async function verificarAccess(request, env) {
  const jwt = request.headers.get('cf-access-jwt-assertion');
  const equipo = (env.CF_ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!jwt || !equipo || !env.CF_ACCESS_AUD) return null;
  try {
    const [h, p, firma] = jwt.split('.');
    const cabecera = b64urlAJson(h);
    const datos = b64urlAJson(p);
    if (cabecera.alg !== 'RS256') return null;
    const jwk = (await clavesDeAccess(equipo)).find((k) => k.kid === cabecera.kid);
    if (!jwk) return null;
    const clave = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valida = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', clave, b64urlABytes(firma), new TextEncoder().encode(`${h}.${p}`));
    const audiencias = Array.isArray(datos.aud) ? datos.aud : [datos.aud];
    const ahora = Math.floor(Date.now() / 1000);
    if (!valida || !audiencias.includes(env.CF_ACCESS_AUD) || datos.iss !== `https://${equipo}` || !(datos.exp > ahora)) return null;
    return datos.email || 'usuario-access';
  } catch {
    return null;
  }
}

/* ---------- Token de la API (client_credentials, catalog:write) ---------- */

let token = { valor: null, vence: 0, cliente: '' };

async function tokenApi(env, renovar = false) {
  if (!renovar && token.valor && token.cliente === env.MUM_ID_CLIENTE && token.vence > Date.now()) return token.valor;
  const respuesta = await fetch(`${env.MUM_API_URL.replace(/\/+$/, '')}/oauth/token`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${btoa(`${env.MUM_ID_CLIENTE}:${env.MUM_API_SECRET}`)}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=catalog%3Awrite',
  });
  if (!respuesta.ok) throw Object.assign(new Error('La API rechazó las credenciales del administrador.'), { status: 502 });
  const { access_token: valor, expires_in: segundos = 900 } = await respuesta.json();
  token = { valor, cliente: env.MUM_ID_CLIENTE, vence: Date.now() + Math.max(30, segundos - 60) * 1000 };
  return valor;
}

/* ---------- Reenvío ---------- */

/**
 * @param {Request} request solicitud original (/api/admin/<ruta>?<consulta>)
 * @param {object} env variables de entorno
 * @param {string} ruta ruta relativa a /api/admin, sin barra inicial
 * @param {{ exigirAccess?: boolean }} opciones en local se omite Access (solo loopback)
 */
export async function atenderAdmin(request, env, ruta, { exigirAccess = true } = {}) {
  if (exigirAccess) {
    if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) return json(503, { message: 'El administrador no está habilitado: falta configurar Cloudflare Access.' });
    if (!(await verificarAccess(request, env))) return json(403, { message: 'Acceso no autorizado.' });
  }
  if (!env.MUM_API_URL || !env.MUM_ID_CLIENTE || !env.MUM_API_SECRET) {
    return json(503, { message: 'El administrador no está configurado: faltan MUM_API_URL, MUM_ID_CLIENTE o MUM_API_SECRET.' });
  }

  const limpia = String(ruta || '').replace(/^\/+|\/+$/g, '');
  const metodo = request.method.toUpperCase();
  if (!RUTAS_PERMITIDAS.some(([m, patron]) => m === metodo && patron.test(limpia))) {
    return json(404, { message: 'Ruta no disponible en el administrador.' });
  }

  let cuerpo;
  if (metodo !== 'GET' && metodo !== 'DELETE') {
    cuerpo = await request.text();
    if (cuerpo.length > MAX_CUERPO) return json(413, { message: 'La solicitud es demasiado grande.' });
  }

  const consulta = new URL(request.url).search;
  const destino = `${env.MUM_API_URL.replace(/\/+$/, '')}/api/v1/${limpia}${consulta}`;
  const reenviar = async (renovar) =>
    fetch(destino, {
      method: metodo,
      headers: {
        'x-application-token': await tokenApi(env, renovar),
        ...(cuerpo !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: cuerpo,
    });

  try {
    let respuesta = await reenviar(false);
    if (respuesta.status === 401) respuesta = await reenviar(true); // token vencido o revocado
    return new Response(await respuesta.text(), {
      status: respuesta.status,
      headers: {
        'content-type': respuesta.headers.get('content-type') || 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    return json(error.status || 502, { message: error.status ? error.message : 'No se pudo contactar la API.' });
  }
}
