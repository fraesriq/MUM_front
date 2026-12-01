import assert from 'node:assert/strict';
import { it } from 'node:test';
import { onRequest } from '../functions/api/v1/[[ruta]].js';

const request = (path, method = 'GET') => new Request(`https://site.example/api/v1/${path}`, { method });
const bindings = () => ({ MUM_API_URL: 'https://catalog.example', MUM_ID_CLIENTE: 'client', MUM_API_SECRET: 'fixture' });

it('returns no body for HEAD when bindings are missing', async () => {
  const response = await onRequest({ env: {}, request: request('categorias', 'HEAD') });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(await response.text(), '');
});

it('serves categories and gallery using server-only OAuth', async (t) => {
  const env = bindings();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, 'manual');
    if (url.endsWith('/oauth/token')) {
      assert.equal(options.headers.Authorization, `Basic ${btoa('client:fixture')}`);
      assert.match(options.body, /scope=catalog%3Aread/);
      return Response.json({ access_token: 'test-token', expires_in: 900 });
    }
    assert.equal(options.headers['X-Application-Token'], 'test-token');
    return Response.json({ items: [1] });
  });
  for (const path of ['categorias', 'galeria?page=2']) {
    const response = await onRequest({ env, request: request(path) });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { items: [1] });
    if (path.startsWith('galeria')) assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  assert.deepEqual(calls, ['/oauth/token', '/api/v1/categorias', '/api/v1/galeria?page=2'].map(path => env.MUM_API_URL + path));
});

it('rejects redirects from OAuth and catalog without forwarding them', async (t) => {
  for (const stage of ['oauth', 'catalog']) {
    const upstream = t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(options.redirect, 'manual');
      if (stage === 'catalog' && url.endsWith('/oauth/token')) return Response.json({ access_token: 'fixture' });
      return Response.redirect('https://unused.invalid/', 307);
    });
    const r = await onRequest({ env: bindings(), request: request('categorias') });
    assert.equal(r.status, 502);
    assert.equal(r.headers.has('location'), false);
    assert.equal(upstream.mock.callCount(), stage === 'oauth' ? 1 : 2);
    upstream.mock.restore();
  }
});

it('rejects unsupported operations and invalid bindings without upstream requests', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  for (const [env, req, status] of [
    [bindings(), request('especies', 'POST'), 405],
    [bindings(), request('archivos'), 404],
    [bindings(), request('galeria?limit=999'), 400],
    [{}, request('categorias'), 503],
    [{ ...bindings(), MUM_API_URL: 'http://catalog.example' }, request('categorias'), 503],
  ]) assert.equal((await onRequest({ env, request: req })).status, status);
  assert.equal(upstream.mock.callCount(), 0);
});
