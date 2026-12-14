import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const DURACION_MS = 280;
const ENFOCABLES = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Pop-up de "Normas de visita". El texto viene de src/data/<humedal>/normasVisita.json.
 * Se cierra con la X, con Escape o con un clic fuera del panel. Mantiene el foco dentro mientras está abierto
 * y lo devuelve al botón que lo abrió al cerrarse.
 */
export default function ModalNormasVisita({ abierto, alCerrar, normas }) {
  const [montado, setMontado] = useState(abierto);
  const [visible, setVisible] = useState(false);
  const panel = useRef(null);
  const botonCerrar = useRef(null);
  const anterior = useRef(null);

  // Montar -> animar entrada; cerrar -> animar salida y desmontar.
  useEffect(() => {
    if (abierto) {
      anterior.current = document.activeElement;
      setMontado(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const t = setTimeout(() => setMontado(false), DURACION_MS);
    return () => clearTimeout(t);
  }, [abierto]);

  // Mientras está montado: bloquea el scroll de la página, enfoca la X y escucha el teclado.
  useEffect(() => {
    if (!montado) return undefined;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botonCerrar.current?.focus();

    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        alCerrar();
        return;
      }
      if (e.key !== 'Tab' || !panel.current) return;
      const lista = [...panel.current.querySelectorAll(ENFOCABLES)];
      if (!lista.length) return;
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflowPrevio;
      anterior.current?.focus?.();
    };
  }, [montado, alCerrar]);

  if (!montado || !normas) return null;

  return createPortal(
    <div
      className={`mum-modal${visible ? ' mum-modal--visible' : ''}`}
      onMouseDown={(e) => e.target === e.currentTarget && alCerrar()}
    >
      <div
        ref={panel}
        className="mum-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="normas-visita-titulo"
        aria-describedby={normas.intro ? 'normas-visita-intro' : undefined}
      >
        <div className="mum-modal__cabecera">
          <h2 id="normas-visita-titulo" className="h3 m-0">{normas.titulo || 'Normas de visita'}</h2>
          <button ref={botonCerrar} type="button" className="mum-modal__cerrar" onClick={alCerrar} aria-label="Cerrar normas de visita">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="mum-modal__cuerpo">
          {normas.intro && <p id="normas-visita-intro" className="text-muted">{normas.intro}</p>}
          {(normas.secciones ?? []).map((s) => (
            <section key={s.titulo} className="mum-modal__seccion">
              <h3 className="h6 fw-bold">{s.titulo}</h3>
              <ul className="mum-modal__lista">
                {(s.items ?? []).map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          ))}
          {normas.cierre && <p className="mum-modal__cierre m-0">{normas.cierre}</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
