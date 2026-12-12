import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import EstadoVacio from '../ui/EstadoVacio';
import TarjetaEspecie from './TarjetaEspecie';
import TarjetaExpandida from './TarjetaExpandida';

const DURACION = 550;
const CURVA = 'cubic-bezier(0.22, 1, 0.36, 1)';
const sinMovimiento = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1 columna a 360 px, 2 en tableta, 3 y 4 en escritorio (RNF01).
 * Con expandible, al pulsar una tarjeta se abre a todo el ancho con la ficha completa
 * y las demás tarjetas bajan para darle espacio (sin cambiar de página).
 *
 * Animación (técnica FLIP): antes del cambio se mide dónde está cada tarjeta; después,
 * cada una parte desde su posición anterior y se desliza a la nueva. La tarjeta que se
 * abre crece desde el tamaño que tenía recortando su contenido (clip-path), sin deformarlo.
 */
export default function GrillaEspecies({ especies, textoVacio = 'No hay fichas que mostrar.', expandible = false }) {
  const [abierta, setAbierta] = useState(null);
  const ultimaAbierta = useRef(null);
  const nodos = useRef(new Map());
  const previas = useRef(null);

  const medir = () => {
    const rects = new Map();
    nodos.current.forEach((nodo, id) => rects.set(id, nodo.getBoundingClientRect()));
    previas.current = rects;
  };

  const cerrar = useCallback(() => {
    medir();
    setAbierta(null);
  }, []);
  const abrir = useCallback((id) => {
    medir();
    ultimaAbierta.current = id;
    setAbierta(id);
  }, []);

  useLayoutEffect(() => {
    const antes = previas.current;
    previas.current = null;
    if (!antes || sinMovimiento()) return;
    nodos.current.forEach((nodo, id) => {
      const viejo = antes.get(id);
      if (!viejo || typeof nodo.animate !== 'function') return;
      nodo.getAnimations?.().forEach((a) => a.cancel());
      const nuevo = nodo.getBoundingClientRect();
      const opciones = { duration: DURACION, easing: CURVA };
      if (id === abierta) {
        const arriba = Math.max(0, viejo.top - nuevo.top);
        const izq = Math.max(0, viejo.left - nuevo.left);
        const der = Math.max(0, nuevo.right - viejo.right);
        const abajo = Math.max(0, nuevo.bottom - viejo.bottom);
        nodo.animate(
          [{ clipPath: `inset(${arriba}px ${der}px ${abajo}px ${izq}px round 1rem)` }, { clipPath: 'inset(0px 0px 0px 0px round 1rem)' }],
          opciones,
        );
        return;
      }
      const dx = viejo.left - nuevo.left;
      const dy = viejo.top - nuevo.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      nodo.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], opciones);
    });
  }, [abierta]);

  // Al cerrar, el foco vuelve a la tarjeta que se abrió.
  useEffect(() => {
    if (abierta === null && ultimaAbierta.current) document.getElementById(`tarjeta-${ultimaAbierta.current}`)?.focus({ preventScroll: true });
  }, [abierta]);

  // Si la ficha abierta deja de estar en la lista (por ejemplo, al cambiar de categoría), se cierra.
  useEffect(() => {
    if (abierta && !especies?.some((e) => e.id === abierta)) setAbierta(null);
  }, [especies, abierta]);

  const registrar = (id) => (nodo) => {
    if (nodo) nodos.current.set(id, nodo);
    else nodos.current.delete(id);
  };

  if (!especies?.length) return <EstadoVacio titulo={textoVacio} />;
  return (
    <div className="row g-3 row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4">
      {especies.map((e) =>
        expandible && e.id === abierta ? (
          <div className="col mum-grilla__abierta" key={e.id} ref={registrar(e.id)}>
            <TarjetaExpandida especie={e} onCerrar={cerrar} />
          </div>
        ) : (
          <div className="col" key={e.id} ref={expandible ? registrar(e.id) : undefined}>
            <TarjetaEspecie especie={e} onAbrir={expandible ? abrir : undefined} />
          </div>
        ),
      )}
    </div>
  );
}
