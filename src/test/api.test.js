import { afterEach, describe, expect, it, vi } from 'vitest';
import { cargarHumedal, normalizarDatos } from '../services/api';

describe('Capa de datos (RF09, RF10, RNF08)', () => {
  it('descarta registros dañados sin caerse', () => {
    const d = normalizarDatos({
      territorio: { nombre: 'x' },
      especies: [{ id: 'a', categoria: 'aves', nombreComun: 'Bien' }, { id: 'b', categoria: 'inventada', nombreComun: 'Mal' }, null, { categoria: 'aves' }],
      lugares: [{ id: 'l1', nombre: 'Lugar' }, { nombre: 'Sin id' }],
    });
    expect(d.especies).toHaveLength(1);
    expect(d.lugares).toHaveLength(1);
    expect(d.galeria).toEqual({ fotos: [], video: null });
  });

  it('carga el humedal Mayaca con sus 8 lugares', async () => {
    const d = await cargarHumedal('mayaca');
    expect(d.lugares).toHaveLength(8);
  });

  it('carga la instancia de otro humedal con los mismos componentes (RF10)', async () => {
    const d = await cargarHumedal('demo');
    expect(d.territorio.nombre).toBe('Humedal de ejemplo');
  });

  it('un humedal inexistente falla con un mensaje claro', async () => {
    await expect(cargarHumedal('no-existe')).rejects.toThrow(/No hay datos/);
  });
});

describe('Modo API (Catálogo MUM v1 vía proxy)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const cargarModuloConApi = async () => {
    vi.stubEnv('VITE_USAR_API', 'true');
    vi.resetModules();
    return import('../services/api');
  };
  const ok = (cuerpo) => ({ ok: true, status: 200, json: async () => cuerpo });
  const falla = (estado, cuerpo = {}) => ({ ok: false, status: estado, json: async () => cuerpo });

  const ficha = (slug, extra = {}) => ({ slug, nombre_comun: `Nombre ${slug}`, ...extra });
  const respuestas = {
    '/api/v1/categorias': [
      { id_categoria: 1, nombre: 'Aves', slug: 'aves', orden: 1 },
      { id_categoria: 2, nombre: 'Flora', slug: 'flora', orden: 2 },
    ],
    '/api/v1/especies?categoria=aves': [ficha('garza-blanca', { nombre_cientifico: 'Ardea alba' })],
    '/api/v1/especies?categoria=flora': [],
    '/api/v1/lugares': [
      { slug: 'poza-del-8', nombre: 'Poza del 8', latitud: null, longitud: null, url_mapa: null },
      { slug: 'lagunilla', nombre: 'Lagunilla', latitud: -32.88, longitud: -71.25, url_mapa: 'https://maps.example/x' },
      { slug: 'cero', nombre: 'Cero', latitud: 0, longitud: 0 },
    ],
    '/api/v1/galeria?page=1&limit=100': { items: [{ id_archivo: 9, url: 'https://f.example/a.jpg', url_expires_in: 300, texto_alt: 'Laguna', credito: 'Autora', orden_carrusel: 1 }], total: 1, page: 1, limit: 20 },
    '/api/v1/contenidos/aprobados?seccion=inicio&page=1&limit=20': { items: [{ id_contenido: 4, seccion: 'inicio', titulo: 'Bienvenida', texto: 'Hola', orden: 1 }], total: 1, page: 1, limit: 20 },
  };
  const falso = (mapa = respuestas) => vi.fn(async (url) => (url.replace('/api/v1', '/api/v1') in mapa ? ok(mapa[url]) : falla(404)));

  it('consume categorías → especies por slug y normaliza la respuesta', async () => {
    const fetchFalso = falso();
    vi.stubGlobal('fetch', fetchFalso);
    const api = await cargarModuloConApi();
    expect(api.modoDatos).toBe('api');
    const d = await api.cargarHumedal('mayaca');
    expect(d.especies).toHaveLength(1);
    expect(d.especies[0]).toMatchObject({ id: 'garza-blanca', categoria: 'aves', nombreCientifico: 'Ardea alba' });
    expect(d.galeria.fotos[0]).toMatchObject({ url: 'https://f.example/a.jpg', alt: 'Laguna', credito: 'Autora' });
    expect(d.contenidos.inicio[0].titulo).toBe('Bienvenida');
    // el navegador solo habla con el proxy: nunca manda cabeceras de token ni cookies
    for (const [, opciones] of fetchFalso.mock.calls) {
      expect(opciones.credentials).toBe('omit');
      expect(opciones.headers['X-Application-Token']).toBeUndefined();
    }
  });

  it('sin coordenadas confirmadas no hay ubicación ni punto en (0,0)', async () => {
    vi.stubGlobal('fetch', falso());
    const api = await cargarModuloConApi();
    const d = await api.cargarHumedal('mayaca');
    const por = Object.fromEntries(d.lugares.map((l) => [l.id, l]));
    expect(por['poza-del-8'].ubicacion).toBeNull();
    expect(por.cero.ubicacion).toBeNull();
    expect(por.lagunilla.ubicacion.url).toBe('https://maps.example/x');
    expect(d.lugares.every((l) => l.posicionPlano === null)).toBe(true);
  });

  it('una lista vacía es un resultado válido, no un error', async () => {
    vi.stubGlobal('fetch', falso({ ...respuestas, '/api/v1/especies?categoria=aves': [] }));
    const api = await cargarModuloConApi();
    const d = await api.cargarHumedal('mayaca');
    expect(d.especies).toHaveLength(0);
  });

  it('si fallan lugares, galería o contenidos el sitio igual carga', async () => {
    const parcial = { '/api/v1/categorias': respuestas['/api/v1/categorias'], '/api/v1/especies?categoria=aves': respuestas['/api/v1/especies?categoria=aves'], '/api/v1/especies?categoria=flora': [] };
    vi.stubGlobal('fetch', falso(parcial));
    const api = await cargarModuloConApi();
    const d = await api.cargarHumedal('mayaca');
    expect(d.especies).toHaveLength(1);
    expect(d.lugares).toEqual([]);
    expect(d.galeria.fotos).toEqual([]);
  });

  it('si no responden las categorías la carga falla con el estado real', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => falla(500, { message: 'Error' })));
    const api = await cargarModuloConApi();
    await expect(api.cargarHumedal('mayaca')).rejects.toMatchObject({ estado: 500 });
  });

  it('un 404 de detalle se distingue de una lista vacía y "gestion" ni se consulta', async () => {
    const fetchFalso = vi.fn(async () => falla(404, { message: 'No existe' }));
    vi.stubGlobal('fetch', fetchFalso);
    const api = await cargarModuloConApi();
    await expect(api.cargarDetalle('especie', 'no-existe', { categoria: 'aves' })).rejects.toMatchObject({ estado: 404 });
    await expect(api.cargarDetalle('lugar', 'gestion')).rejects.toMatchObject({ estado: 404 });
    await expect(api.cargarDetalle('lugar', '../x')).rejects.toMatchObject({ estado: 404 });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('el detalle por slug devuelve la ficha mapeada', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok(ficha('garza-blanca', { descripcion: 'Ave grande', archivos: [{ id_archivo: 1, url: 'https://f.example/g.jpg', url_expires_in: 300, es_portada_ficha: true, texto_alt: 'Garza' }] }))));
    const api = await cargarModuloConApi();
    const e = await api.cargarDetalle('especie', 'garza-blanca', { categoria: 'aves' });
    expect(e).toMatchObject({ id: 'garza-blanca', descripcion: 'Ave grande' });
    expect(e.foto.url).toBe('https://f.example/g.jpg');
    expect(e.foto.urlVence).toBeGreaterThan(Date.now());
  });

  it('si el listado de lugares viene sin fotos, las toma del detalle por slug', async () => {
    const mapa = {
      ...respuestas,
      '/api/v1/lugares': [{ slug: 'poza-del-8', nombre: 'Poza del 8', orden: 1, latitud: null, longitud: null }],
      '/api/v1/lugares/poza-del-8': { slug: 'poza-del-8', nombre: 'Poza del 8', descripcion: 'Una poza', archivos: [{ id_archivo: 7, tipo: 'foto', url: 'https://f.example/poza.jpg', url_expires_in: 3600, es_portada_lugar: 1, texto_alt: 'Poza' }] },
    };
    vi.stubGlobal('fetch', falso(mapa));
    const api = await cargarModuloConApi();
    const d = await api.cargarHumedal('mayaca');
    expect(d.lugares[0].fotos[0].url).toBe('https://f.example/poza.jpg');
    expect(d.lugares[0].descripcion).toBe('Una poza');
  });
});
