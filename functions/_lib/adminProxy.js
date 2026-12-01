/**
 * Intermediario del administrador de imágenes (/api/admin/*).
 *
 * - El navegador nunca recibe el secreto de la API: aquí se pide el token de aplicación
 *   (client_credentials, catalog:write) y se reenvía la solicitud.
 * - La persona inicia sesión con su usuario de la tabla `usuario` (POST auth/login). El token
 *   de usuario queda en una cookie HttpOnly + SameSite=Strict: JavaScript no puede leerlo
 *   y otros sitios no pueden usarlo. Se reenvía a la API como "Authorization: Bearer".
 * - Las solicitudes que modifican algo exigen la cabecera x-mum-admin (defensa extra CSRF).
 *
 * Lo usan la Pages Function (functions/api/admin/[[path]].js) y el middleware de Vite en local.
 * Variables: MUM_ADMIN_ID_CLIENTE, MUM_ADMIN_SECRET (cliente catalog:write) y la URL de la API:
 * MUM_ADMIN_API_URL si se define (ej. back local), si no MUM_API_URL (la misma del sitio).
 */

const COOKIE = 'mum_admin_sesion';
const urlApi = (env) => (env.MUM_ADMIN_API_URL || env.MUM_API_URL || '').replace(/\/+$/, '');
const MAX_CUERPO = 64 * 1024;

// Solo estas rutas de la API se pueden alcanzar desde el administrador.
const RUTAS_PERMITIDAS = [
  ['GET', /^auth\/me$/],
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

const json = (status, cuerpo, extra = {}) =>
  new Response(cuerpo === null ? null : JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

function leerCookie(request) {
  const cookies = request.headers.get('cookie') || '';
  const par = cookies.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  const valor = par ? par.slice(COOKIE.length + 1) : '';
  return /^[A-Za-z0-9._-]+$/.test(valor) ? valor : null;
}

function cookieSesion(request, valor, segundos) {
  const segura = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${valor}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${segundos}${segura}`;
}

/* ---------- Token de aplicación (client_credentials, catalog:write) ---------- */

let tokenApp = { valor: null, vence: 0, cliente: '' };

async function tokenAplicacion(env, renovar = false) {
  if (!renovar && tokenApp.valor && tokenApp.cliente === env.MUM_ADMIN_ID_CLIENTE && tokenApp.vence > Date.now()) return tokenApp.valor;
  const respuesta = await fetch(`${urlApi(env)}/oauth/token`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${btoa(`${env.MUM_ADMIN_ID_CLIENTE}:${env.MUM_ADMIN_SECRET}`)}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=catalog%3Awrite',
  });
  if (!respuesta.ok) throw Object.assign(new Error('La API rechazó las credenciales del administrador (MUM_ADMIN_*).'), { status: 502 });
  const { access_token: valor, expires_in: segundos = 900 } = await respuesta.json();
  tokenApp = { valor, cliente: env.MUM_ADMIN_ID_CLIENTE, vence: Date.now() + Math.max(30, segundos - 60) * 1000 };
  return valor;
}

async function llamarApi(env, metodo, ruta, { consulta = '', cuerpo, tokenUsuario } = {}) {
  const destino = `${urlApi(env)}/api/v1/${ruta}${consulta}`;
  const enviar = async (renovar) =>
    fetch(destino, {
      method: metodo,
      headers: {
        'x-application-token': await tokenAplicacion(env, renovar),
        ...(tokenUsuario ? { authorization: `Bearer ${tokenUsuario}` } : {}),
        ...(cuerpo !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: cuerpo,
    });
  let respuesta = await enviar(false);
  if (respuesta.status === 401) {
    // Puede ser el token de aplicación vencido: se renueva una vez. Si el 401 es del usuario, se devuelve tal cual.
    const texto = await respuesta.clone().text();
    if (texto.includes('invalid_application_token')) respuesta = await enviar(true);
  }
  return respuesta;
}

/* ---------- Atención de /api/admin/<ruta> ---------- */

export async function atenderAdmin(request, env, ruta) {
  if (!urlApi(env) || !env.MUM_ADMIN_ID_CLIENTE || !env.MUM_ADMIN_SECRET) {
    return json(503, { message: 'El administrador no está configurado: faltan MUM_API_URL, MUM_ADMIN_ID_CLIENTE o MUM_ADMIN_SECRET.' });
  }
  const limpia = String(ruta || '').replace(/^\/+|\/+$/g, '');
  const metodo = request.method.toUpperCase();

  if (metodo !== 'GET' && request.headers.get('x-mum-admin') !== '1') {
    return json(403, { message: 'Solicitud no permitida.' });
  }

  let cuerpo;
  if (metodo !== 'GET' && metodo !== 'DELETE') {
    cuerpo = await request.text();
    if (cuerpo.length > MAX_CUERPO) return json(413, { message: 'La solicitud es demasiado grande.' });
  }

  try {
    // Cerrar sesión: solo borra la cookie.
    if (metodo === 'POST' && limpia === 'auth/logout') {
      return json(200, { ok: true }, { 'set-cookie': cookieSesion(request, '', 0) });
    }

    // Iniciar sesión: el token queda en la cookie; al navegador solo vuelven los datos del usuario.
    if (metodo === 'POST' && limpia === 'auth/login') {
      const respuesta = await llamarApi(env, 'POST', 'auth/login', { cuerpo });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok || !datos.token) return json(respuesta.status === 200 ? 502 : respuesta.status, { error: datos.error, message: datos.message || 'No se pudo iniciar sesión.' });
      return json(200, { usuario: datos.usuario }, { 'set-cookie': cookieSesion(request, datos.token, datos.expires_in || 28800) });
    }

    if (!RUTAS_PERMITIDAS.some(([m, patron]) => m === metodo && patron.test(limpia))) {
      return json(404, { message: 'Ruta no disponible en el administrador.' });
    }

    const tokenUsuario = leerCookie(request);
    if (!tokenUsuario) return json(401, { error: 'invalid_user_token', message: 'Debes iniciar sesión para continuar.' });

    const respuesta = await llamarApi(env, metodo, limpia, { consulta: new URL(request.url).search, cuerpo, tokenUsuario });
    const texto = await respuesta.text();
    const extra = respuesta.status === 401 && texto.includes('invalid_user_token') ? { 'set-cookie': cookieSesion(request, '', 0) } : {};
    return new Response(texto, {
      status: respuesta.status,
      headers: { 'content-type': respuesta.headers.get('content-type') || 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
    });
  } catch (error) {
    return json(error.status || 502, { message: error.status ? error.message : 'No se pudo contactar la API.' });
  }
}
