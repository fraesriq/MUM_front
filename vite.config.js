import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { atenderAdmin } from './functions/_lib/adminProxy.js';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * En desarrollo, /api/admin/* lo atiende el mismo intermediario que la Pages Function
 * (functions/_lib/adminProxy.js), con las variables MUM_* del .env. Vite no las expone al
 * navegador porque no empiezan con VITE_. Se registra antes del proxy de /api, así que
 * /api/admin no llega al proxy de lectura. Solo responde desde este equipo.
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
        const cabeceras = {};
        for (const nombre of ['content-type', 'cookie', 'x-mum-admin']) if (req.headers[nombre]) cabeceras[nombre] = req.headers[nombre];
        const request = new Request(`http://localhost${req.originalUrl}`, {
          method: req.method,
          headers: cabeceras,
          body: cuerpo && req.method !== 'GET' && req.method !== 'HEAD' ? cuerpo : undefined,
        });
        const respuesta = await atenderAdmin(request, env, req.url.split('?')[0]);
        res.statusCode = respuesta.status;
        respuesta.headers.forEach((valor, nombre) => res.setHeader(nombre, valor));
        res.end(Buffer.from(await respuesta.arrayBuffer()));
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), adminLocal(loadEnv(mode, process.cwd(), 'MUM_'))],
  server: {
    // En desarrollo, /api va al proxy local (npm run proxy), que guarda las credenciales.
    proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    css: false,
  },
}));
