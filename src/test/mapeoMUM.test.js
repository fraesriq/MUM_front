import { describe, expect, it } from 'vitest';
import { listaDe, mapArchivo, mapEspecie, mapGaleria, mapLugar, resolverCategorias } from '../services/mapeoMUM';

describe('Mapeo del Catálogo MUM', () => {
  it('listaDe acepta arreglo simple, { items } y valores raros', () => {
    expect(listaDe([1])).toEqual([1]);
    expect(listaDe({ items: [2], total: 1 })).toEqual([2]);
    expect(listaDe(null)).toEqual([]);
    expect(listaDe({ data: [1] })).toEqual([]);
  });

  it('resuelve los slugs de categoría por nombre o por preferencia', () => {
    const api = [{ slug: 'aves-nativas', nombre: 'Aves' }, { slug: 'plantas', nombre: 'Flora' }, { slug: 'otra-fauna', nombre: 'Otra fauna' }];
    expect(resolverCategorias(api)).toEqual({ aves: 'aves-nativas', fauna: 'otra-fauna', flora: 'plantas' });
    expect(resolverCategorias(api, { flora: 'flora-x' }).flora).toBe('flora-x');
    expect(resolverCategorias([])).toEqual({});
  });

  it('mapArchivo calcula el vencimiento y descarta archivos sin url', () => {
    const f = mapArchivo({ id_archivo: 3, url: 'https://x/y.jpg', url_expires_in: 300, texto_alt: 'alt', credito: 'Autor' });
    expect(f.alt).toBe('alt');
    expect(f.urlVence).toBeGreaterThan(Date.now() + 290_000);
    expect(mapArchivo({ id_archivo: 4 })).toBeNull();
  });

  it('una especie sin nombre científico ni foto queda limpia (RN02)', () => {
    const e = mapEspecie({ slug: 'x', nombre_comun: 'X' }, 'flora');
    expect(e.nombreCientifico).toBeNull();
    expect(e.foto).toBeNull();
    expect(mapEspecie({ nombre_comun: 'sin slug' }, 'flora')).toBeNull();
  });

  it('la foto de portada va primero, luego por orden de carrusel', () => {
    const e = mapEspecie({ slug: 'x', nombre_comun: 'X', archivos: [
      { url: 'https://x/2', orden_carrusel: 2 }, { url: 'https://x/1', orden_carrusel: 1 }, { url: 'https://x/p', es_portada_ficha: true, orden_carrusel: 9 },
    ] }, 'aves');
    expect(e.fotos.map((f) => f.url)).toEqual(['https://x/p', 'https://x/1', 'https://x/2']);
  });

  it('un lugar con coordenadas null no tiene ubicación', () => {
    expect(mapLugar({ slug: 'a', nombre: 'A', latitud: null, longitud: null, url_mapa: null }).ubicacion).toBeNull();
    expect(mapLugar({ slug: 'a', nombre: 'A', latitud: '-32.8', longitud: '-71.2' }).ubicacion.lat).toBe(-32.8);
  });

  it('la galería separa fotos y video', () => {
    const g = mapGaleria({ items: [{ url: 'https://x/a.jpg' }, { url: 'https://x/v.mp4', tipo: 'video', titulo: 'Video' }] });
    expect(g.fotos).toHaveLength(1);
    expect(g.video).toMatchObject({ src: 'https://x/v.mp4', titulo: 'Video' });
  });
});
