import { afterEach, describe, expect, test, vi } from 'vitest';
import { atenderAdmin } from '../../functions/_lib/adminProxy.js';

const env = { MUM_API_URL: 'https://api.test', MUM_ADMIN_ID_CLIENTE: 'client_admin', MUM_ADMIN_SECRET: 'secreto' };
const jsonResp = (status, cuerpo) => new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });

/** fetch falso: entrega token de aplicación y registra lo que llega a la API. */
function apiFalsa(responder) {
  const llamadas = [];
  globalThis.fetch = vi.fn(async (url, opciones = {}) => {
    if (String(url).endsWith('/oauth/token')) return jsonResp(200, { access_token: 'app-token', expires_in: 900 });
    llamadas.push({ url: String(url), metodo: opciones.method, cabeceras: opciones.headers, cuerpo: opciones.body });
    return responder(String(url), opciones);
  });
  return llamadas;
}
const pedir = (ruta, { metodo = 'GET', cookie, cuerpo, admin = true, https = false } = {}) =>
  new Request(`${https ? 'https' : 'http'}://sitio.test/api/admin/${ruta}`, {
    method: metodo,
    headers: { ...(cookie ? { cookie } : {}), ...(admin ? { 'x-mum-admin': '1' } : {}), ...(cuerpo ? { 'content-type': 'application/json' } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });

afterEach(() => vi.restoreAllMocks());

describe('intermediario del administrador', () => {
  test('el login deja el token en una cookie HttpOnly y no lo entrega al navegador', async () => {
    apiFalsa(() => jsonResp(200, { token: 'jwt.usuario.firma', expires_in: 28800, usuario: { id_usuario: 1, email: 'a@b.cl', rol: 'editor' } }));
    const r = await atenderAdmin(pedir('auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.cl', password: 'x' }, https: true }), env, 'auth/login');
    const cookie = r.headers.get('set-cookie');
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ usuario: { id_usuario: 1, email: 'a@b.cl', rol: 'editor' } });
    expect(cookie).toContain('mum_admin_sesion=jwt.usuario.firma');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Secure');
  });

  test('un login rechazado no fija cookie y devuelve el mensaje de la API', async () => {
    apiFalsa(() => jsonResp(401, { error: 'invalid_credentials', message: 'Correo o contraseña incorrectos.' }));
    const r = await atenderAdmin(pedir('auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.cl', password: 'x' } }), env, 'auth/login');
    expect(r.status).toBe(401);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect((await r.json()).message).toBe('Correo o contraseña incorrectos.');
  });

  test('sin sesión responde 401 sin llamar a la API', async () => {
    const llamadas = apiFalsa(() => jsonResp(200, {}));
    const r = await atenderAdmin(pedir('archivos'), env, 'archivos');
    expect(r.status).toBe(401);
    expect(llamadas).toHaveLength(0);
  });

  test('con sesión reenvía el token de usuario como Bearer y el de aplicación aparte', async () => {
    const llamadas = apiFalsa(() => jsonResp(200, { items: [] }));
    const r = await atenderAdmin(pedir('archivos?permiso=pendiente', { cookie: 'otra=1; mum_admin_sesion=jwt.u.f' }), env, 'archivos');
    expect(r.status).toBe(200);
    expect(llamadas[0].url).toBe('https://api.test/api/v1/archivos?permiso=pendiente');
    expect(llamadas[0].cabeceras.authorization).toBe('Bearer jwt.u.f');
    expect(llamadas[0].cabeceras['x-application-token']).toBe('app-token');
  });

  test('si la API dice que la sesión no vale, borra la cookie', async () => {
    apiFalsa(() => jsonResp(401, { error: 'invalid_user_token', message: 'Debes iniciar sesión para continuar.' }));
    const r = await atenderAdmin(pedir('archivos', { cookie: 'mum_admin_sesion=vencido.a.b' }), env, 'archivos');
    expect(r.status).toBe(401);
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  test('bloquea cambios sin la cabecera x-mum-admin, rutas no permitidas y configuración faltante', async () => {
    const llamadas = apiFalsa(() => jsonResp(200, {}));
    expect((await atenderAdmin(pedir('archivos/1', { metodo: 'DELETE', cookie: 'mum_admin_sesion=a.b.c', admin: false }), env, 'archivos/1')).status).toBe(403);
    expect((await atenderAdmin(pedir('especies/1', { metodo: 'DELETE', cookie: 'mum_admin_sesion=a.b.c' }), env, 'especies/1')).status).toBe(404);
    expect((await atenderAdmin(pedir('../oauth/token', { cookie: 'mum_admin_sesion=a.b.c' }), env, '../oauth/token')).status).toBe(404);
    expect((await atenderAdmin(pedir('archivos'), {}, 'archivos')).status).toBe(503);
    expect(llamadas).toHaveLength(0);
  });

  test('cerrar sesión borra la cookie', async () => {
    const r = await atenderAdmin(pedir('auth/logout', { metodo: 'POST', cuerpo: {} }), env, 'auth/logout');
    expect(r.status).toBe(200);
    expect(r.headers.get('set-cookie')).toContain('Max-Age=0');
  });
});
