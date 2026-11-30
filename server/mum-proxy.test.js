import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { crearServidor } from './mum-proxy.js';

const SECRETO = 'secreto-super-privado';
let amont, proxy, base, llamadas;
let modo = { oauth: 'ok', catalogo: 'ok' };
let emitidos = 0;

const escuchar = (srv) => new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${srv.address().port}`)));

before(async () => {
  amont = http.createServer((req, res) => {
    llamadas.push({ metodo: req.method, ruta: req.url, token: req.headers['x-application-token'], auth: req.headers.authorization });
    const json = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url === '/oauth/token') {
      if (modo.oauth === 'limitado') { res.writeHead(429, { 'Retry-After': '42' }); return res.end('{}'); }
      if (modo.oauth === 'caido') return json(401, { error: 'invalid_client' });
      return json(200, { access_token: `tok${++emitidos}`, token_type: 'Bearer', expires_in: 900, scope: 'catalog:read' });
    }
    if (modo.catalogo === 'limitado') { res.writeHead(429, { 'Retry-After': '7' }); return res.end('{}'); }
    if (modo.catalogo === 'lento') return; // no responde: provoca tiempo agotado
    if (modo.catalogo === 'expira' && req.headers['x-application-token'] === 'tok1') return json(401, { error: 'unauthorized' });
    json(200, [{ ok: true, ruta: req.url }]);
  });
  const origen = await escuchar(amont);
  proxy = crearServidor({ origin: origen, id: 'cliente-web', secret: SECRETO, timeoutMs: 400 });
  base = await escuchar(proxy);
});
after(() => { amont.close(); proxy.close(); });
const reiniciar = () => { llamadas = []; modo = { oauth: 'ok', catalogo: 'ok' }; };
const get = (ruta, opciones) => fetch(`${base}${ruta}`, opciones);

describe('Proxy de lectura del Catálogo MUM', () => {
  it('pide el token con Basic y alcance explícito, y lo manda en X-Application-Token', async () => {
    reiniciar();
    const r = await get('/api/v1/especies?categoria=aves');
    assert.equal(r.status, 200);
    const oauth = llamadas.find((l) => l.ruta === '/oauth/token');
    assert.match(oauth.auth, /^Basic /);
    assert.equal(Buffer.from(oauth.auth.slice(6), 'base64').toString(), `cliente-web:${SECRETO}`);
    const cat = llamadas.find((l) => l.ruta.startsWith('/api/v1/especies'));
    assert.equal(cat.token, 'tok1');
    assert.equal(cat.auth, undefined);
    assert.equal(cat.ruta, '/api/v1/especies?categoria=aves');
  });

  it('reutiliza el token: varias lecturas, una sola emisión', async () => {
    reiniciar();
    await Promise.all([get('/api/v1/lugares'), get('/api/v1/categorias'), get('/api/v1/galeria?page=1&limit=20')]);
    assert.equal(llamadas.filter((l) => l.ruta === '/oauth/token').length, 0); // ya estaba en caché
  });

  it('nunca expone el secreto ni el token en la respuesta', async () => {
    reiniciar();
    const r = await get('/api/v1/lugares');
    const texto = await r.text();
    assert.ok(!texto.includes(SECRETO));
    assert.ok(!texto.includes('tok1'));
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  });

  it('rechaza métodos de escritura', async () => {
    reiniciar();
    for (const metodo of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const r = await get('/api/v1/especies', { method: metodo });
      assert.equal(r.status, 405);
    }
    assert.equal(llamadas.length, 0);
  });

  it('no reenvía rutas de gestión, archivos, coordenadas ni detalles que exigen escritura', async () => {
    reiniciar();
    for (const ruta of ['/api/v1/especies/gestion', '/api/v1/lugares/gestion', '/api/v1/archivos', '/api/v1/coordenadas', '/api/v1/categorias/5', '/api/v1/contenidos', '/oauth/token', '/api/v1/archivos/cargas']) {
      assert.equal((await get(ruta)).status, 404, ruta);
    }
    assert.equal(llamadas.length, 0);
  });

  it('acepta el detalle público por slug', async () => {
    reiniciar();
    assert.equal((await get('/api/v1/lugares/poza-del-8')).status, 200);
    assert.equal((await get('/api/v1/especies/ave-de-ejemplo')).status, 200);
  });

  it('solo pasa parámetros conocidos y rechaza valores sospechosos', async () => {
    reiniciar();
    assert.equal((await get('/api/v1/especies?categoria=../../x')).status, 400);
    await get('/api/v1/especies?categoria=aves&estado=pendiente&otro=1');
    const cat = llamadas.find((l) => l.ruta.startsWith('/api/v1/especies'));
    assert.equal(cat.ruta, '/api/v1/especies?categoria=aves');
  });

  it('si el token vence, renueva UNA vez y reintenta', async () => {
    reiniciar();
    modo.catalogo = 'expira';
    const r = await get('/api/v1/contenidos/aprobados?seccion=inicio');
    assert.equal(r.status, 200);
    assert.equal(llamadas.filter((l) => l.ruta === '/oauth/token').length, 1); // una sola renovación
    const lecturas = llamadas.filter((l) => l.ruta.startsWith('/api/v1/contenidos'));
    assert.deepEqual(lecturas.map((l) => l.token), ['tok1', 'tok2']);
  });

  it('si la autenticación falla, responde 502 sin detalles internos', async () => {
    reiniciar();
    modo.oauth = 'caido';
    const srv2 = crearServidor({ origin: `http://127.0.0.1:${amont.address().port}`, id: 'x', secret: 'y', timeoutMs: 400 });
    const b2 = await escuchar(srv2);
    const r = await fetch(`${b2}/api/v1/lugares`);
    assert.equal(r.status, 502);
    assert.deepEqual(Object.keys(await r.json()), ['message']);
    srv2.close();
  });

  it('si la API no responde, devuelve 504 en vez de colgarse', async () => {
    reiniciar();
    modo.catalogo = 'lento';
    const r = await get('/api/v1/categorias');
    assert.equal(r.status, 504);
  });

  it('valida page y limit (1 a 100) y reenvía los válidos', async () => {
    reiniciar();
    for (const ruta of ['limit=0', 'limit=101', 'limit=abc', 'page=0', 'page=-1']) {
      assert.equal((await get(`/api/v1/galeria?${ruta}`)).status, 400, ruta);
    }
    assert.equal((await get('/api/v1/galeria?page=2&limit=100')).status, 200);
  });

  it('las respuestas con URLs firmadas (galería y detalles) no se guardan en caché', async () => {
    reiniciar();
    for (const ruta of ['/api/v1/galeria', '/api/v1/galeria/3', '/api/v1/especies/ave-de-ejemplo', '/api/v1/lugares/poza-del-8']) {
      assert.equal((await get(ruta)).headers.get('cache-control'), 'no-store', ruta);
    }
    assert.match((await get('/api/v1/categorias')).headers.get('cache-control'), /max-age/);
  });

  it('un 429 de la API se transmite con su Retry-After', async () => {
    reiniciar();
    modo.catalogo = 'limitado';
    const r = await get('/api/v1/categorias');
    assert.equal(r.status, 429);
    assert.equal(r.headers.get('retry-after'), '7');
  });

  it('un 429 al emitir el token respeta Retry-After y no reintenta en bucle', async () => {
    reiniciar();
    modo.oauth = 'limitado';
    const srv3 = crearServidor({ origin: `http://127.0.0.1:${amont.address().port}`, id: 'x', secret: 'y', timeoutMs: 400 });
    const b3 = await escuchar(srv3);
    const r = await fetch(`${b3}/api/v1/lugares`);
    assert.equal(r.status, 503);
    assert.equal(r.headers.get('retry-after'), '42');
    assert.equal(llamadas.filter((l) => l.ruta === '/oauth/token').length, 1);
    srv3.close();
  });

  it('exige credenciales para arrancar', () => {
    assert.throws(() => crearServidor({ origin: 'http://x' }), /Faltan MUM_API_URL/);
  });
});
