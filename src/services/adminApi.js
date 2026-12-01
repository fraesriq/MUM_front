/**
 * Capa de datos del administrador de imágenes.
 * Todo pasa por /api/admin (intermediario del servidor): el navegador nunca ve el secreto.
 * La única llamada directa es el PUT del archivo a R2, con la URL firmada que entrega la API.
 */
const BASE = '/api/admin';
export const TAMANO_MAXIMO = 10 * 1024 * 1024; // R2_MAX_FILE_SIZE_BYTES del back
export const EVENTO_SESION_EXPIRADA = 'mum-admin-sesion-expirada';

export class ErrorAdmin extends Error {
  constructor(mensaje, estado) {
    super(mensaje);
    this.estado = estado;
  }
}

async function pedir(ruta, { method = 'GET', body, params } = {}) {
  const consulta = params
    ? `?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''))}`
    : '';
  let respuesta;
  try {
    respuesta = await fetch(`${BASE}/${ruta}${consulta === '?' ? '' : consulta}`, {
      method,
      credentials: 'same-origin', // la sesión viaja en una cookie HttpOnly que fija el intermediario
      headers: { 'x-mum-admin': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ErrorAdmin('No hay conexión con el servidor.', 0);
  }
  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = null;
  }
  if (!respuesta.ok) {
    // Sesión vencida o cerrada en otra pestaña: el administrador vuelve a la pantalla de login.
    if (respuesta.status === 401 && datos?.error === 'invalid_user_token') window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    const mensaje =
      datos?.message ||
      (respuesta.status === 403 ? 'No tienes acceso al administrador.' : `Error ${respuesta.status} al consultar la API.`);
    throw new ErrorAdmin(mensaje, respuesta.status);
  }
  return datos;
}

/** Sube un archivo en tres pasos: autorización, PUT directo a R2 y confirmación con metadatos. */
async function subir(archivo, metadatos, alAvanzar = () => {}) {
  if (archivo.size > TAMANO_MAXIMO) throw new ErrorAdmin('El archivo supera los 10 MB permitidos.', 400);
  alAvanzar('autorizando');
  const carga = await pedir('archivos/cargas', {
    method: 'POST',
    body: { tipo: metadatos.tipo, content_type: archivo.type, tamanio_bytes: archivo.size },
  });

  alAvanzar('subiendo');
  let r2;
  try {
    r2 = await fetch(carga.upload_url, { method: 'PUT', headers: carga.required_headers, body: archivo });
  } catch {
    throw new ErrorAdmin('No se pudo subir a R2. Revisa la regla CORS del bucket para este dominio.', 0);
  }
  if (!r2.ok) throw new ErrorAdmin(`R2 rechazó el archivo (${r2.status}).`, r2.status);

  alAvanzar('confirmando');
  return pedir('archivos/cargas/confirmar', {
    method: 'POST',
    body: { object_key: carga.object_key, content_type: archivo.type, tamanio_bytes: archivo.size, ...metadatos },
  });
}

/** Recorre todas las páginas de un listado de gestión (máximo 100 por página). */
async function todas(ruta, params = {}) {
  const items = [];
  for (let page = 1; page <= 50; page += 1) {
    const r = await pedir(ruta, { params: { ...params, page, limit: 100 } });
    items.push(...(r?.items ?? []));
    if (items.length >= (r?.total ?? 0) || !r?.items?.length) break;
  }
  return items;
}

export const adminApi = {
  auth: {
    login: (email, password) => pedir('auth/login', { method: 'POST', body: { email, password } }),
    logout: () => pedir('auth/logout', { method: 'POST', body: {} }),
    yo: () => pedir('auth/me'),
  },
  archivos: {
    listar: (filtros) => pedir('archivos', { params: filtros }),
    obtener: (id) => pedir(`archivos/${id}`),
    asociaciones: (id) => pedir(`archivos/${id}/asociaciones`),
    actualizar: (id, cambios) => pedir(`archivos/${id}`, { method: 'PUT', body: cambios }),
    eliminar: (id) => pedir(`archivos/${id}`, { method: 'DELETE' }),
    subir,
  },
  categorias: () => pedir('categorias'),
  especies: () => todas('especies/gestion'),
  lugares: () => todas('lugares/gestion'),
  asociar: (recurso, idFicha, idArchivo, datos) => pedir(`${recurso}/${idFicha}/archivos/${idArchivo}`, { method: 'PUT', body: datos }),
  desasociar: (recurso, idFicha, idArchivo) => pedir(`${recurso}/${idFicha}/archivos/${idArchivo}`, { method: 'DELETE' }),
};
