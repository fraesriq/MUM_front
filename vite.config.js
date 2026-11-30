import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { atenderAdmin } from './functions/_lib/adminProxy.js';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * En desarrollo, /api/admin/* lo atiende el mismo intermediario que en Cloudflare
 * Pages, con las variables MUM_* del .env (nunca llegan al navegador: Vite solo
 * expone las VITE_*). Sin Cloudflare Access, así que solo responde a este equipo.
 */
function adminLocal(env) {
  return {
    name: 'mum-admin-local',
    configureServer(server) {
      server.middlewares.use('/api/admin', async (req, res) => {
        if (!LOOPBACK.has(req.socket.remoteAddress)) {
          res.statusCode = 403;
          res.end('{"message":"El administrador local solo responde desde este equipo."}');
          return;
        }
        const partes = [];
        for await (const parte of req) partes.push(parte);
        const cuerpo = partes.length ? Buffer.concat(partes) : undefined;
        const request = new Request(`http://localhost${req.originalUrl}`, {
          method: req.method,
          headers: req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {},
          body: cuerpo && req.method !== 'GET' && req.method !== 'HEAD' ? cuerpo : undefined,
        });
        const ruta = req.url.split('?')[0];
        const respuesta = await atenderAdmin(request, env, ruta, { exigirAccess: false });
        res.statusCode = respuesta.status;
        respuesta.headers.forEach((valor, nombre) => res.setHeader(nombre, valor));
        res.end(Buffer.from(await respuesta.arrayBuffer()));
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), adminLocal(loadEnv(mode, process.cwd(), 'MUM_'))],
}));
