// Cloudflare Pages Function: /api/admin/* -> API de MUM (ver functions/_lib/adminProxy.js).
import { atenderAdmin } from '../../_lib/adminProxy.js';

export const onRequest = ({ request, env, params }) => {
  const ruta = Array.isArray(params.path) ? params.path.join('/') : params.path || '';
  return atenderAdmin(request, env, ruta);
};
