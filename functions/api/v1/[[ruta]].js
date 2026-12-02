import { crearProxy } from '../../../server/catalogo-proxy.js';

const porEntorno = new WeakMap();

export async function onRequest({ env, request }) {
  let atender = porEntorno.get(env);
  if (!atender) {
    try {
      const url = new URL(env.MUM_API_URL);
      if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
      atender = crearProxy({
        origin: url.origin, id: env.MUM_ID_CLIENTE, secret: env.MUM_API_SECRET,
        timeoutMs: Number(env.MUM_TIMEOUT_MS) || 8000, compartirEmision: false,
      });
      porEntorno.set(env, atender);
    } catch {
      return new Response(request.method === 'HEAD' ? null : JSON.stringify({ message: 'Configuración del catálogo no disponible.' }), {
        status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }
  }
  const respuesta = await atender(request);
  return request.method === 'HEAD' ? new Response(null, respuesta) : respuesta;
}
