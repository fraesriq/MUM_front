import { Children, cloneElement, useCallback, useEffect, useRef, useState } from 'react';

// ---- Ajustes fáciles de cambiar ----
const INTERVALO = 4000; // ms que se queda quieta cada página antes de avanzar sola
const DURACION = 600; // ms del deslizamiento (debe coincidir con --mum-carr-duracion en main.css)
const UMBRAL_DESLIZAR = 40; // px de arrastre para cambiar de página
const REANUDAR_TACTIL_MS = 500; // espera tras soltar el dedo antes de volver a contar

/** Tarjetas por página: 3 en escritorio, 2 en tablet, 1 en móvil. */
const CONSULTAS = [
  ['(min-width: 992px)', 3],
  ['(min-width: 768px)', 2],
];
const porPaginaActual = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return 3;
  const hit = CONSULTAS.find(([q]) => window.matchMedia(q).matches);
  return hit ? hit[1] : 1;
};

/**
 * Carrusel por páginas: muestra un grupo de tarjetas y cada 4 s desliza al siguiente
 * (0,6 s, ease-in-out). Se detiene con el cursor encima o con foco de teclado.
 * El bucle no tiene final: se agrega una copia de la última página al inicio y de
 * la primera al final, y al terminar el deslizamiento se salta sin animación a la real.
 */
export default function CarruselHorizontal({ etiqueta, children }) {
  const tarjetas = Children.toArray(children);
  const n = tarjetas.length;

  const [porPagina, setPorPagina] = useState(porPaginaActual);
  const paginas = [];
  for (let i = 0; i < n; i += porPagina) paginas.push(tarjetas.slice(i, i + porPagina));
  const total = paginas.length;
  const enBucle = total > 1;

  // pos 0 y pos total+1 son las copias; las páginas reales van de 1 a total.
  const [pos, setPos] = useState(1);
  const [conTransicion, setConTransicion] = useState(true);
  const [pausa, setPausa] = useState({ cursor: false, foco: false, tactil: false });
  const deslizando = useRef(false);
  const arrastre = useRef(null);
  const suprimirClic = useRef(false);
  const reanudar = useRef(null);
  const sinMovimiento = useRef(false);

  useEffect(() => {
    sinMovimiento.current = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // Al cambiar de ancho se rearman las páginas manteniendo visible la primera tarjeta actual.
  const porPaginaRef = useRef(porPagina);
  const posRef = useRef(pos);
  posRef.current = pos;
  useEffect(() => {
    const alCambiar = () => {
      const previo = porPaginaRef.current;
      const nuevo = porPaginaActual();
      if (previo === nuevo) return;
      const paginasPrevias = Math.ceil(n / previo);
      const real = ((posRef.current - 1 + paginasPrevias) % paginasPrevias) + 1;
      porPaginaRef.current = nuevo;
      deslizando.current = false;
      setConTransicion(false);
      setPorPagina(nuevo);
      setPos(Math.floor(((real - 1) * previo) / nuevo) + 1);
    };
    const listas = CONSULTAS.map(([q]) => window.matchMedia?.(q)).filter(Boolean);
    listas.forEach((m) => m.addEventListener?.('change', alCambiar));
    return () => listas.forEach((m) => m.removeEventListener?.('change', alCambiar));
  }, [n]);

  // Tras un salto sin animación, se reactiva la transición en el siguiente cuadro.
  useEffect(() => {
    if (conTransicion) return undefined;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setConTransicion(true)));
    return () => cancelAnimationFrame(id);
  }, [conTransicion]);

  const ir = useCallback((destino) => {
    if (!enBucle || deslizando.current) return;
    if (sinMovimiento.current) {
      // Sin animación: cambia de página directo, sin pasar por las copias.
      setConTransicion(false);
      setPos((p) => ((((typeof destino === 'function' ? destino(p) : destino) - 1) % total) + total) % total + 1);
      return;
    }
    deslizando.current = true;
    setPos(destino);
  }, [enBucle, total]);

  const siguiente = useCallback(() => ir((p) => p + 1), [ir]);
  const anterior = useCallback(() => ir((p) => p - 1), [ir]);

  /** Cierra un deslizamiento; si quedó en una copia, salta sin animación a la página real. */
  const terminar = useCallback(() => {
    if (!deslizando.current) return;
    deslizando.current = false;
    const p = posRef.current;
    if (p === 0 || p === total + 1) {
      setConTransicion(false);
      setPos(p === 0 ? total : 1);
    }
  }, [total]);
  const alTerminar = (e) => {
    if (e.target === e.currentTarget && e.propertyName === 'transform') terminar();
  };
  // Respaldo por si el navegador no avisa el fin de la transición (pestaña oculta, etc.).
  useEffect(() => {
    if (!deslizando.current) return undefined;
    const id = setTimeout(terminar, DURACION + 100);
    return () => clearTimeout(id);
  }, [pos, terminar]);

  // Avance automático: el conteo se reinicia después de cada página.
  const pausado = pausa.cursor || pausa.foco || pausa.tactil;
  useEffect(() => {
    if (!enBucle || pausado || sinMovimiento.current) return undefined;
    const id = setTimeout(siguiente, INTERVALO);
    return () => clearTimeout(id);
  }, [enBucle, pausado, pos, siguiente]);

  useEffect(() => () => clearTimeout(reanudar.current), []);

  const pausar = (motivo, valor) => setPausa((p) => (p[motivo] === valor ? p : { ...p, [motivo]: valor }));

  // Deslizar con dedo o mouse.
  const alPresionar = (e) => {
    if (!enBucle || (e.pointerType === 'mouse' && e.button !== 0)) return;
    arrastre.current = { x: e.clientX };
    if (e.pointerType !== 'mouse') {
      clearTimeout(reanudar.current);
      pausar('tactil', true);
    }
  };
  const alSoltar = (e) => {
    const a = arrastre.current;
    arrastre.current = null;
    if (e.pointerType !== 'mouse') {
      clearTimeout(reanudar.current);
      reanudar.current = setTimeout(() => pausar('tactil', false), REANUDAR_TACTIL_MS);
    }
    if (!a) return;
    const dx = e.clientX - a.x;
    if (Math.abs(dx) < UMBRAL_DESLIZAR) return;
    suprimirClic.current = true;
    if (dx < 0) siguiente();
    else anterior();
  };
  const alClicCaptura = (e) => {
    if (!suprimirClic.current) return;
    suprimirClic.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const alTeclear = (e) => {
    if (e.key === 'ArrowLeft') anterior();
    if (e.key === 'ArrowRight') siguiente();
  };

  if (!n) return null;

  const pistaPaginas = enBucle
    ? [{ clave: 'copia-final', copia: true, items: paginas[total - 1] }, ...paginas.map((items, i) => ({ clave: `p${i}`, items })), { clave: 'copia-inicio', copia: true, items: paginas[0] }]
    : [{ clave: 'p0', items: paginas[0] }];
  const indiceVisible = enBucle ? pos : 0;

  return (
    <div
      className="mum-carr"
      role="region"
      aria-roledescription="carrusel"
      aria-label={etiqueta}
      onMouseEnter={() => pausar('cursor', true)}
      onMouseLeave={() => pausar('cursor', false)}
      onFocus={(e) => { if (esFocoTeclado(e.target)) pausar('foco', true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) pausar('foco', false); }}
      onKeyDown={alTeclear}
    >
      <div
        className="mum-carr__visor"
        onPointerDown={alPresionar}
        onPointerUp={alSoltar}
        onPointerCancel={() => { arrastre.current = null; pausar('tactil', false); }}
        onClickCapture={alClicCaptura}
        onDragStart={(e) => e.preventDefault()}
      >
        <div
          className={`mum-carr__pista${conTransicion ? '' : ' mum-carr__pista--sin-transicion'}`}
          style={{ transform: `translateX(${-indiceVisible * 100}%)` }}
          onTransitionEnd={alTerminar}
        >
          {pistaPaginas.map((pagina, i) => {
            const activa = i === indiceVisible;
            return (
              <div
                key={pagina.clave}
                className="mum-carr__pagina"
                role="group"
                aria-roledescription="página"
                aria-label={pagina.copia ? undefined : `${i + (enBucle ? 0 : 1)} de ${total}`}
                aria-hidden={activa && !pagina.copia ? undefined : 'true'}
                inert={activa && !pagina.copia ? undefined : ''}
                style={{ '--mum-carr-por-pagina': porPagina }}
              >
                {pagina.items.map((t, j) => (
                  <div className="mum-carr__tarjeta" key={`${pagina.clave}-${j}`}>
                    {pagina.copia ? cloneElement(t, { tabIndex: -1 }) : t}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {enBucle && (
        <>
          <button type="button" className="mum-carr__control mum-carr__control--prev" aria-label="Anterior" onClick={anterior}>
            <Chevron dir="izq" />
          </button>
          <button type="button" className="mum-carr__control mum-carr__control--next" aria-label="Siguiente" onClick={siguiente}>
            <Chevron dir="der" />
          </button>
        </>
      )}
    </div>
  );
}

/** true solo cuando el foco llegó con teclado (no con un clic). */
function esFocoTeclado(el) {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
}

function Chevron({ dir }) {
  return (
    <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={dir === 'izq' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}
