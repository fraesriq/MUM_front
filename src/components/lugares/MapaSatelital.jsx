import { useEffect, useRef, useState } from 'react';
import { coordenadaDe } from './coordenadasMUM';

const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
let promesa = null;

/** Carga Leaflet una sola vez desde el CDN (hoja de estilos y script). */
function cargarLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sin ventana'));
  if (window.L) return Promise.resolve(window.L);
  if (promesa) return promesa;
  promesa = new Promise((ok, fallo) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${LEAFLET}.css`;
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = `${LEAFLET}.js`;
    js.async = true;
    js.onload = () => (window.L ? ok(window.L) : fallo(new Error('Leaflet no disponible')));
    js.onerror = () => {
      promesa = null;
      fallo(new Error('No se pudo cargar Leaflet'));
    };
    document.head.appendChild(js);
  });
  return promesa;
}

const icono = (L, numero, activo) =>
  L.divIcon({
    className: '',
    html: `<div class="mum-pin-sat${activo ? ' mum-pin-sat--activo' : ''}">${numero}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

/**
 * Mapa satelital centrado en los puntos del MUM (no en todo el mundo).
 * Si Leaflet no carga (sin conexión, CDN bloqueado), muestra el plano esquemático de respaldo.
 */
export default function MapaSatelital({ lugares, seleccionadoId, onSeleccionar, respaldo, compacto = false, acercar = false, enfoque = 0 }) {
  const caja = useRef(null);
  const mapa = useRef(null);
  const marcadores = useRef(new Map());
  const alSeleccionar = useRef(onSeleccionar);
  const anterior = useRef(seleccionadoId);
  const ultimoEnfoque = useRef(enfoque);
  const [estado, setEstado] = useState('cargando');
  alSeleccionar.current = onSeleccionar;

  const puntos = lugares
    .map((l, i) => ({ id: l.id, nombre: l.nombre, numero: l.orden ?? i + 1, c: coordenadaDe(l, i) }))
    .filter((p) => p.c);
  const clave = puntos.map((p) => `${p.id}:${p.c.lat},${p.c.lng}`).join('|');

  // Crea el mapa una vez que Leaflet está listo.
  useEffect(() => {
    if (!puntos.length) return undefined;
    let vivo = true;
    cargarLeaflet()
      .then((L) => {
        if (!vivo || !caja.current) return;
        const satelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19,
          attribution: '© Esri, Maxar, Earthstar Geographics',
        });
        const etiquetas = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });
        const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
        const m = L.map(caja.current, { layers: [satelite, etiquetas], scrollWheelZoom: false, attributionControl: false });
        // Se conserva el crédito de las imágenes (lo exigen Esri y OpenStreetMap); solo se quita el prefijo "Leaflet".
        L.control.attribution({ prefix: false }).addTo(m);
        L.control.layers({ Satélite: satelite, Calles: calles }, { 'Nombres de lugares': etiquetas }).addTo(m);
        L.control.scale({ imperial: false }).addTo(m);

        const grupo = L.featureGroup();
        puntos.forEach((p) => {
          const mk = L.marker([p.c.lat, p.c.lng], { icon: icono(L, p.numero, p.id === seleccionadoId), title: p.nombre, alt: p.nombre, keyboard: true });
          mk.on('click', () => alSeleccionar.current?.(p.id));
          mk.addTo(grupo);
          marcadores.current.set(p.id, { mk, numero: p.numero });
        });
        grupo.addTo(m);
        // Encuadre sobre los puntos del MUM; el mapa no se puede alejar ni mover fuera de la zona.
        const limite = grupo.getBounds().pad(0.35);
        m.fitBounds(grupo.getBounds().pad(0.15));
        m.setMaxBounds(limite);
        m.options.maxBoundsViscosity = 1.0;
        m.setMinZoom(m.getBoundsZoom(limite));
        mapa.current = { m, L };
        setEstado('listo');
        setTimeout(() => m.invalidateSize(), 50);
      })
      .catch(() => vivo && setEstado('error'));
    return () => {
      vivo = false;
      marcadores.current.clear();
      if (mapa.current) {
        mapa.current.m.remove();
        mapa.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  // Resalta el punto elegido y lo centra sin cambiar el zoom.
  useEffect(() => {
    const ctx = mapa.current;
    if (!ctx || estado !== 'listo') return;
    marcadores.current.forEach(({ mk, numero }, id) => {
      mk.setIcon(icono(ctx.L, numero, id === seleccionadoId));
      mk.setZIndexOffset(id === seleccionadoId ? 1000 : 0);
    });
    // Solo se mueve el mapa cuando el lugar elegido cambia (no al cargar).
    if (anterior.current === seleccionadoId && ultimoEnfoque.current === enfoque) return;
    anterior.current = seleccionadoId;
    ultimoEnfoque.current = enfoque;
    const sel = marcadores.current.get(seleccionadoId);
    if (!sel) return;
    const destino = sel.mk.getLatLng();
    const movimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (acercar) {
      const zoom = Math.max(ctx.m.getZoom(), 17);
      if (movimiento) ctx.m.setView(destino, zoom, { animate: false });
      else ctx.m.flyTo(destino, zoom, { duration: 0.9 });
    } else {
      ctx.m.panTo(destino, { animate: !movimiento });
    }
  }, [seleccionadoId, estado, enfoque]);

  if (!puntos.length || estado === 'error') return respaldo;
  return (
    <div className={`mum-mapa-satelital rounded-5 overflow-hidden position-relative${compacto ? ' mum-mapa-satelital--compacto' : ''}`}>
      <div ref={caja} className="mum-mapa-satelital__lienzo" role="region" aria-label="Mapa satelital de los lugares del humedal" />
      {estado === 'cargando' && <p className="mum-mapa-satelital__cargando m-0">Cargando mapa…</p>}
    </div>
  );
}
