import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { crearProxy } from './catalogo-proxy.js';
export { RUTAS_PERMITIDAS } from './catalogo-proxy.js';

export function crearServidor(config, fetchImpl = fetch) {
  const atender = crearProxy(config, fetchImpl);
  return http.createServer(async (req, res) => {
    const respuesta = await atender(req);
    res.writeHead(respuesta.status, Object.fromEntries(respuesta.headers));
    res.end(await respuesta.text());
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
