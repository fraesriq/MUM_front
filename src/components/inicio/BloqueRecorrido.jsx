import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { rutaLugar } from '../../utils/categorias';
import MapaInteractivo from '../lugares/MapaInteractivo';
import MapaSatelital from '../lugares/MapaSatelital';
import { coordenadaDe } from '../lugares/coordenadasMUM';

const Pin = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);

/**
 * Recorrido de la portada: lista de lugares + tarjeta con mapa satelital.
 * Elegir un lugar (en la lista o en el mapa) lo resalta en ambos y actualiza la tarjeta.
 */
export default function BloqueRecorrido({ lugares }) {
  const [seleccionado, setSeleccionado] = useState(lugares?.[0]?.id);
  const [enfoque, setEnfoque] = useState(0);
  const tarjeta = useRef(null);
  // Elegir un lugar enfoca el mapa en él (aunque ya estuviera elegido) y, si el mapa no se ve, lo trae a la vista.
  const elegir = (id, traerMapa = false) => {
    setSeleccionado(id);
    setEnfoque((n) => n + 1);
    const nodo = tarjeta.current;
    if (traerMapa && nodo) {
      const r = nodo.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        nodo.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' });
      }
    }
  };
  if (!lugares?.length) return null;
  const idx = Math.max(0, lugares.findIndex((l) => l.id === seleccionado));
  const lugar = lugares[idx];
  const hayPlano = lugares.some((l) => l.posicionPlano);
  const hayMapa = hayPlano || lugares.some((l, i) => coordenadaDe(l, i));

  return (
    <section aria-labelledby="recorrido-titulo">
      <h2 id="recorrido-titulo" className="h2">Un recorrido de {lugares.length} lugares</h2>
      <p className="text-muted">Camina a tu ritmo, sin reservas ni registro.</p>
      <div className="row g-4 align-items-center">
        <div className="col-lg-7">
          <ol className="mum-rec-lista">
            {lugares.map((l, i) => {
              const activo = l.id === lugar.id;
              return (
                <li key={l.id}>
                  <button type="button" className={`mum-rec-fila${activo ? ' mum-rec-fila--activa' : ''}`} aria-pressed={activo} onClick={() => elegir(l.id, true)}>
                    <span className="mum-rec-fila__num" aria-hidden="true">{l.orden ?? i + 1}</span>
                    <span className="mum-rec-fila__nombre">{l.nombre}</span>
                    {hayMapa && (
                      <span className="mum-rec-fila__ver">
                        <Pin /> Ver en el mapa
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="col-lg-5">
          <div className="mum-rec-tarjeta" ref={tarjeta}>
            {hayMapa && (
              <div className="mum-rec-tarjeta__mapa position-relative">
                <span className="mum-rec-tarjeta__etiqueta">
                  <span aria-hidden="true" className="mum-rec-tarjeta__punto" /> Mapa interactivo
                </span>
                <MapaSatelital
                  compacto
                  acercar
                  enfoque={enfoque}
                  lugares={lugares}
                  seleccionadoId={lugar.id}
                  onSeleccionar={(id) => elegir(id)}
                  respaldo={hayPlano ? <MapaInteractivo lugares={lugares} seleccionadoId={lugar.id} onSeleccionar={(id) => elegir(id)} /> : null}
                />
              </div>
            )}
            <div className="mum-rec-tarjeta__texto" aria-live="polite">
              <p className="mum-rec-tarjeta__eyebrow">Lugar {idx + 1} de {lugares.length}</p>
              <h3 className="mum-rec-tarjeta__titulo">{lugar.nombre}</h3>
              <p className="mum-rec-tarjeta__ayuda">Toca un punto para ver el lugar y las especies que se pueden encontrar.</p>
            </div>
            <Link to="/lugares" className="btn btn-primary rounded-pill w-100 py-3 fw-semibold">
              Abrir el mapa interactivo <span aria-hidden="true">→</span>
            </Link>
            <p className="text-center mb-0 mt-2 small">
              <Link to={rutaLugar(lugar)}>Ver ficha del lugar</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
