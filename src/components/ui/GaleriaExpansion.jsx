import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ImagenFicha from './ImagenFicha';
import '../../styles/GaleriaExpansion.css';

/** Velocidad del avance automático, en píxeles por milisegundo (≈ 24 px/s). */
const VELOCIDAD = 0.024;
/** Distancia mínima (px) para considerar que un gesto es arrastre y no clic. */
const UMBRAL_ARRASTRE = 6;

/**
 * Galería en bucle continuo con vista ampliada a pantalla completa.
 * Adaptación del diseño "ImageExpansionSlider" al stack del proyecto
 * (React + JSX + Bootstrap + CSS propio, sin Tailwind ni TypeScript).
 *
 * - Avanza sola, lento y constante; se detiene al pasar el cursor, al enfocar
 *   con teclado, con la vista ampliada abierta o si el sistema pide menos movimiento.
 * - Flechas, puntos y arrastre llevan a cualquier tarjeta (el bucle no tiene final).
 *
 * @param {{ items: Array<{ id: string, foto?: object, categoria?: string, alt: string, to?: string }>, etiqueta?: string }} props
 */
export default function GaleriaExpansion({ items, etiqueta = 'Galería' }) {
  const total = items.length;
  const enBucle = total > 1;
  const [actual, setActual] = useState(0);
  const [ampliada, setAmpliada] = useState(null);

  const ventanaRef = useRef(null);
  const pistaRef = useRef(null);
  const desplazamientoRef = useRef(0);
  const destinoRef = useRef(null);
  const actualRef = useRef(0);
  const pausasRef = useRef({ cursor: false, foco: false, modal: false, arrastre: false });
  const arrastreRef = useRef(null);
  const suprimirClicHastaRef = useRef(0);

  // Copias de la lista para que el bucle nunca muestre huecos.
  const copias = enBucle ? Math.max(2, Math.ceil(4 / total) + 1) : 1;

  /** Ancho de una tarjeta más el espacio entre tarjetas. */
  const medirPaso = useCallback(() => {
    const pista = pistaRef.current;
    const tarjeta = pista?.firstElementChild;
    if (!tarjeta) return 0;
    const espacio = Number.parseFloat(window.getComputedStyle(pista).columnGap) || 0;
    return tarjeta.getBoundingClientRect().width + espacio;
  }, []);

  /** Mueve la pista y actualiza el punto activo. */
  const pintar = useCallback(() => {
    const pista = pistaRef.current;
    const paso = medirPaso();
    if (!pista || !paso) return;
    const bucle = paso * total;
    // Mantiene el desplazamiento dentro de [0, bucle) sin saltos visibles.
    while (desplazamientoRef.current >= bucle) {
      desplazamientoRef.current -= bucle;
      if (destinoRef.current !== null) destinoRef.current -= bucle;
    }
    while (desplazamientoRef.current < 0) {
      desplazamientoRef.current += bucle;
      if (destinoRef.current !== null) destinoRef.current += bucle;
    }
    pista.style.transform = `translate3d(${-desplazamientoRef.current}px, 0, 0)`;
    const indice = Math.round(desplazamientoRef.current / paso) % total;
    if (indice !== actualRef.current) {
      actualRef.current = indice;
      setActual(indice);
    }
  }, [medirPaso, total]);

  // Bucle de animación: avance automático + transición suave hacia el destino.
  useEffect(() => {
    if (!enBucle) return undefined;
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let cuadro;
    let ultimo;

    const animar = (tiempo) => {
      const delta = ultimo === undefined ? 0 : Math.min(tiempo - ultimo, 50);
      ultimo = tiempo;
      const pausas = pausasRef.current;

      if (destinoRef.current !== null) {
        const falta = destinoRef.current - desplazamientoRef.current;
        if (Math.abs(falta) < 0.5) {
          desplazamientoRef.current = destinoRef.current;
          destinoRef.current = null;
        } else {
          desplazamientoRef.current += falta * Math.min(1, delta * 0.006);
        }
      } else if (!pausas.cursor && !pausas.foco && !pausas.modal && !pausas.arrastre && !sinMovimiento?.matches) {
        desplazamientoRef.current += delta * VELOCIDAD;
      }

      pintar();
      cuadro = window.requestAnimationFrame(animar);
    };

    cuadro = window.requestAnimationFrame(animar);
    return () => window.cancelAnimationFrame(cuadro);
  }, [enBucle, pintar]);

  /** Lleva la galería a la tarjeta `indice` por el camino más corto. */
  const irA = useCallback((indice) => {
    const paso = medirPaso();
    if (!paso || !enBucle) return;
    const bucle = paso * total;
    const destino = (((indice % total) + total) % total) * paso;
    const desde = destinoRef.current ?? desplazamientoRef.current;
    const opciones = [destino - bucle, destino, destino + bucle];
    destinoRef.current = opciones.reduce((a, b) => (Math.abs(b - desde) < Math.abs(a - desde) ? b : a));
  }, [enBucle, medirPaso, total]);

  /** Índice de la tarjeta hacia la que se va (o la actual). */
  const indiceBase = () => {
    const paso = medirPaso();
    if (!paso) return actualRef.current;
    return Math.round((destinoRef.current ?? desplazamientoRef.current) / paso);
  };
  const siguiente = () => irA(indiceBase() + 1);
  const anterior = () => irA(indiceBase() - 1);

  // Arrastre con dedo o mouse.
  const alPresionar = (e) => {
    if (!enBucle || (e.pointerType === 'mouse' && e.button !== 0)) return;
    arrastreRef.current = { x: e.clientX, inicio: desplazamientoRef.current, movido: false, id: e.pointerId };
    destinoRef.current = null;
    pausasRef.current.arrastre = true;
  };
  const alMover = (e) => {
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x;
    if (!arrastre.movido && Math.abs(dx) > UMBRAL_ARRASTRE) {
      arrastre.movido = true;
      ventanaRef.current?.setPointerCapture?.(arrastre.id);
    }
    if (arrastre.movido) desplazamientoRef.current = arrastre.inicio - dx;
  };
  const alSoltar = () => {
    const arrastre = arrastreRef.current;
    if (!arrastre) return;
    arrastreRef.current = null;
    pausasRef.current.arrastre = false;
    if (arrastre.movido) {
      suprimirClicHastaRef.current = Date.now() + 80;
      const paso = medirPaso();
      if (paso) irA(Math.round(desplazamientoRef.current / paso));
    }
  };

  const abrir = (idx) => {
    if (Date.now() < suprimirClicHastaRef.current) return;
    setAmpliada(idx);
  };

  const cerrar = useCallback(() => setAmpliada(null), []);
  const ampliadaSiguiente = useCallback(() => setAmpliada((i) => (i !== null && i < total - 1 ? i + 1 : 0)), [total]);
  const ampliadaAnterior = useCallback(() => setAmpliada((i) => (i !== null && i > 0 ? i - 1 : total - 1)), [total]);

  // Teclado, pausa y bloqueo de scroll mientras la vista ampliada está abierta.
  useEffect(() => {
    pausasRef.current.modal = ampliada !== null;
    if (ampliada === null) return undefined;
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'ArrowRight') ampliadaSiguiente();
      if (e.key === 'ArrowLeft') ampliadaAnterior();
    };
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', alTeclear);
    return () => {
      document.body.style.overflow = overflowPrevio;
      window.removeEventListener('keydown', alTeclear);
    };
  }, [ampliada, cerrar, ampliadaSiguiente, ampliadaAnterior]);

  if (!total) return null;
  const itemAmpliado = ampliada !== null ? items[ampliada] : null;

  return (
    <div
      className="mum-galeria-exp"
      role="region"
      aria-roledescription="carrusel"
      aria-label={etiqueta}
      onMouseEnter={() => { pausasRef.current.cursor = true; }}
      onMouseLeave={() => { pausasRef.current.cursor = false; }}
      onFocus={(e) => { if (esFocoTeclado(e.target)) pausasRef.current.foco = true; }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) pausasRef.current.foco = false; }}
    >
      <div
        ref={ventanaRef}
        className="mum-galeria-exp__ventana"
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        <div ref={pistaRef} className="mum-galeria-exp__pista">
          {Array.from({ length: copias }).flatMap((_, copia) => items.map((item, idx) => (
            <button
              key={`${copia}-${item.id}`}
              type="button"
              className="mum-galeria-exp__tarjeta"
              onClick={() => abrir(idx)}
              onFocus={(e) => { if (copia === 0 && esFocoTeclado(e.target)) irA(idx); }}
              aria-label={`Ampliar imagen: ${item.alt}`}
              aria-hidden={copia > 0 ? 'true' : undefined}
              tabIndex={copia > 0 ? -1 : undefined}
              draggable={false}
            >
              <ImagenFicha foto={item.foto} categoria={item.categoria} alt={item.alt} className="mum-galeria-exp__imagen" />
              <span className="mum-galeria-exp__velo" aria-hidden="true" />
              <span className="mum-galeria-exp__velo-lateral" aria-hidden="true" />
            </button>
          )))}
        </div>
      </div>

      <div className="mum-galeria-exp__pie">
        <div className="mum-galeria-exp__puntos">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`mum-galeria-exp__punto${actual === idx ? ' is-activo' : ''}`}
              onClick={() => irA(idx)}
              aria-label={`Ir a la imagen ${idx + 1}`}
              aria-current={actual === idx ? 'true' : undefined}
            />
          ))}
        </div>
        <div className="mum-galeria-exp__flechas">
          <button type="button" className="mum-galeria-exp__flecha" onClick={anterior} aria-label="Imagen anterior" disabled={!enBucle}>
            <Chevron dir="izq" />
          </button>
          <button type="button" className="mum-galeria-exp__flecha" onClick={siguiente} aria-label="Imagen siguiente" disabled={!enBucle}>
            <Chevron dir="der" />
          </button>
        </div>
      </div>

      {itemAmpliado && (
        <div className="mum-galeria-exp__modal" role="dialog" aria-modal="true" aria-label={itemAmpliado.alt} onClick={cerrar}>
          <button type="button" className="mum-galeria-exp__cerrar" onClick={cerrar} aria-label="Cerrar" autoFocus>✕</button>

          {total > 1 && (
            <button
              type="button"
              className="mum-galeria-exp__modal-flecha mum-galeria-exp__modal-flecha--izq"
              onClick={(e) => { e.stopPropagation(); ampliadaAnterior(); }}
              aria-label="Imagen anterior"
            >
              <Chevron dir="izq" grande />
            </button>
          )}

          <div className="mum-galeria-exp__modal-contenido" onClick={(e) => e.stopPropagation()}>
            <ImagenFicha foto={itemAmpliado.foto} categoria={itemAmpliado.categoria} alt={itemAmpliado.alt} mostrarCredito className="mum-galeria-exp__modal-imagen" />
            <div className="mum-galeria-exp__modal-texto">
              <h3 className="h5 mb-1">{itemAmpliado.alt}</h3>
              <p className="small mb-2">{ampliada + 1} de {total}</p>
              {itemAmpliado.to && (
                <Link to={itemAmpliado.to} className="btn btn-light btn-sm rounded-pill" onClick={cerrar}>Ver ficha</Link>
              )}
            </div>
          </div>

          {total > 1 && (
            <button
              type="button"
              className="mum-galeria-exp__modal-flecha mum-galeria-exp__modal-flecha--der"
              onClick={(e) => { e.stopPropagation(); ampliadaSiguiente(); }}
              aria-label="Imagen siguiente"
            >
              <Chevron dir="der" grande />
            </button>
          )}
        </div>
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

function Chevron({ dir, grande = false }) {
  const tam = grande ? 24 : 16;
  return (
    <svg width={tam} height={tam} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={dir === 'izq' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}
