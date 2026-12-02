import { Children, cloneElement, useCallback, useEffect, useRef } from 'react';

// ---- Ajustes fáciles de cambiar ----
const VELOCIDAD = 30; // píxeles por segundo
const DURACION_SALTO = 450; // milisegundos que dura un salto con las flechas
const SEPARACION = 18; // px entre tarjetas (debe coincidir con --mum-carr-sep en main.css)
const REANUDAR_TACTIL_MS = 2000;

const easeOutCubic = (t) => 1 - (1 - t) ** 3;

/**
 * Carrusel infinito de avance lento. Las tarjetas (children) se duplican por JavaScript;
 * los clones van con aria-hidden y fuera del orden de tabulación.
 * Movimiento con requestAnimationFrame + translateX (sin animaciones CSS ni scroll).
 */
export default function CarruselHorizontal({ etiqueta, children }) {
  const visor = useRef(null);
  const pista = useRef(null);
  const estado = useRef({ x: 0, paso: 0, ciclo: 0, pausa: false, salto: null, reanudar: null });

  const tarjetas = Children.toArray(children);
  const n = tarjetas.length;
  // Con pocas tarjetas hace falta repetir el conjunto para que nunca se vea un hueco.
  const copias = n ? Math.max(2, 1 + Math.ceil(4 / n)) : 0;

  const medir = useCallback(() => {
    const primera = pista.current?.firstElementChild;
    if (!primera) return;
    const e = estado.current;
    e.paso = primera.getBoundingClientRect().width + SEPARACION;
    e.ciclo = e.paso * n;
  }, [n]);

  const pintar = () => {
    const e = estado.current;
    if (e.ciclo > 0) e.x = ((e.x % e.ciclo) + e.ciclo) % e.ciclo;
    if (pista.current) pista.current.style.transform = `translateX(${-e.x}px)`;
  };

  useEffect(() => {
    if (!n) return undefined;
    medir();
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const e = estado.current;
    let ultimo = performance.now();
    let id = 0;

    const cuadro = (ahora) => {
      const dt = Math.min(ahora - ultimo, 100) / 1000; // tope para no dar saltos al volver a la pestaña
      ultimo = ahora;
      if (e.salto) {
        const t = Math.min((ahora - e.salto.inicio) / DURACION_SALTO, 1);
        e.x = e.salto.desde + (e.salto.hasta - e.salto.desde) * easeOutCubic(t);
        if (t >= 1) e.salto = null;
        pintar();
      } else if (!e.pausa && !sinMovimiento) {
        e.x += VELOCIDAD * dt;
        pintar();
      }
      id = requestAnimationFrame(cuadro);
    };
    id = requestAnimationFrame(cuadro);

    const alRedimensionar = () => {
      const antes = e.paso ? e.x / e.paso : 0;
      medir();
      e.x = antes * e.paso; // conserva la posición relativa
      e.salto = null;
      pintar();
    };
    window.addEventListener('resize', alRedimensionar);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(e.reanudar);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, [n, medir]);

  const saltar = (dir) => {
    const e = estado.current;
    if (!e.paso) return;
    const actual = e.x / e.paso;
    // Si ya está casi alineada con un borde, cuenta como alineada: cada clic mueve una tarjeta completa.
    const cercana = Math.round(actual);
    const alineada = Math.abs(actual - cercana) < 0.15;
    const objetivo = dir > 0 ? (alineada ? cercana + 1 : Math.ceil(actual)) : alineada ? cercana - 1 : Math.floor(actual);
    e.salto = { inicio: performance.now(), desde: e.x, hasta: objetivo * e.paso };
  };

  const pausar = () => {
    clearTimeout(estado.current.reanudar);
    estado.current.pausa = true;
  };
  const seguir = () => {
    clearTimeout(estado.current.reanudar);
    estado.current.pausa = false;
  };
  const seguirTrasTocar = () => {
    clearTimeout(estado.current.reanudar);
    estado.current.reanudar = setTimeout(seguir, REANUDAR_TACTIL_MS);
  };

  if (!n) return null;

  return (
    <div className="mum-carr">
      <div className="d-flex gap-2 justify-content-end mb-2">
        <button type="button" className="mum-flecha" aria-label="Anterior" onClick={() => saltar(-1)}>‹</button>
        <button type="button" className="mum-flecha" aria-label="Siguiente" onClick={() => saltar(1)}>›</button>
      </div>
      <div
        ref={visor}
        className="mum-carr__visor"
        aria-label={etiqueta}
        onMouseEnter={pausar}
        onMouseLeave={seguir}
        onTouchStart={pausar}
        onTouchEnd={seguirTrasTocar}
        onTouchCancel={seguirTrasTocar}
      >
        <div ref={pista} className="mum-carr__pista">
          {Array.from({ length: copias }, (_, c) =>
            tarjetas.map((t, i) =>
              c === 0 ? (
                <div className="mum-carr__tarjeta" key={`o-${i}`}>{t}</div>
              ) : (
                <div className="mum-carr__tarjeta" key={`c${c}-${i}`} aria-hidden="true">
                  {cloneElement(t, { tabIndex: -1 })}
                </div>
              ),
            ),
          )}
        </div>
      </div>
    </div>
  );
}
