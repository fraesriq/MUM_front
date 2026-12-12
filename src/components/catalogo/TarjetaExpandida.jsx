import { useEffect, useRef } from 'react';
import useDetalle from '../../hooks/useDetalle';
import DetalleEspecie from './DetalleEspecie';

const sinMovimiento = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Desplaza la página para que el elemento quede centrado, descontando la cabecera fija (.mum-header). */
function centrar(nodo) {
  if (!nodo || typeof window.scrollTo !== 'function') return;
  const rect = nodo.getBoundingClientRect();
  const cabecera = document.querySelector('.mum-header');
  const margen = cabecera ? cabecera.getBoundingClientRect().height : parseFloat(getComputedStyle(nodo).scrollMarginTop) || 0;
  const visible = window.innerHeight - margen;
  const hueco = rect.height < visible ? (visible - rect.height) / 2 : 0;
  const destino = window.scrollY + rect.top - margen - hueco;
  window.scrollTo({ top: Math.max(0, destino), behavior: sinMovimiento() ? 'auto' : 'smooth' });
}

/** Tarjeta abierta dentro de la grilla: ocupa todo el ancho y muestra la ficha completa sin cambiar de página. */
export default function TarjetaExpandida({ especie, onCerrar }) {
  const { ficha, cargando, error, noDisponible } = useDetalle('especie', especie, especie.categoria);
  const caja = useRef(null);
  const idTitulo = `ficha-${especie.id}`;

  // Centra la tarjeta en la pantalla mientras crece. Si es más alta que la pantalla, deja su parte superior visible.
  useEffect(() => {
    document.getElementById(idTitulo)?.focus({ preventScroll: true });
    const espera = setTimeout(() => centrar(caja.current), sinMovimiento() ? 0 : 80);
    return () => clearTimeout(espera);
  }, [idTitulo]);

  useEffect(() => {
    const alTeclear = (ev) => ev.key === 'Escape' && onCerrar();
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  return (
    <article ref={caja} className="mum-tarjeta mum-tarjeta--abierta rounded-4 p-3 p-md-4 position-relative" aria-labelledby={idTitulo}>
      <button type="button" className="btn-close mum-tarjeta__cerrar position-absolute top-0 end-0 m-3" aria-label={`Cerrar ficha de ${especie.nombreComun}`} onClick={onCerrar} />
      {noDisponible ? (
        <p className="m-0" id={idTitulo} tabIndex={-1}>Esta ficha ya no está disponible.</p>
      ) : (
        <DetalleEspecie ficha={ficha} cargando={cargando} error={error} noDisponible={noDisponible} nivelTitulo="h2" idTitulo={idTitulo} />
      )}
    </article>
  );
}
