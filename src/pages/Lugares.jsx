import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDatos } from '../context/DatosContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { rutaLugar } from '../utils/categorias';
import BandaTitulo from '../components/ui/BandaTitulo';
import EstadoVacio from '../components/ui/EstadoVacio';
import MapaInteractivo from '../components/lugares/MapaInteractivo';
import MapaSatelital from '../components/lugares/MapaSatelital';
import PanelLugar from '../components/lugares/PanelLugar';
import { POSICIONES_ESQUEMA } from '../components/lugares/posicionesPlano';

/** Lugares de interés (RF04): plano interactivo y recorrido imprimible. */
export default function Lugares() {
  const { lugares, especies, territorio } = useDatos();
  const foto = territorio.imagenes?.bandas?.lugares;
  useDocumentTitle('Lugares');
  const [seleccionado, setSeleccionado] = useState(lugares[0]?.id);
  const { hash } = useLocation();
  // Enlace directo al mapa (/lugares#mapa), por ejemplo desde el footer.
  useEffect(() => {
    if (hash !== '#mapa') return;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('mapa')?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
  }, [hash, lugares.length]);
  // Tarjeta del recorrido que se resalta un momento al tocar su número en el mapa.
  const [marcado, setMarcado] = useState(null);
  const temporizador = useRef(null);
  useEffect(() => () => clearTimeout(temporizador.current), []);
  const elegirEnMapa = (id) => {
    setSeleccionado(id);
    setMarcado((m) => ({ id, n: (m?.n ?? 0) + 1 }));
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setMarcado(null), 2400);
  };

  if (!lugares.length) {
    return (
      <div className="container pb-5">
        <BandaTitulo titulo="Lugares de interés" color="celeste" foto={foto} />
        <EstadoVacio titulo="Aún no hay lugares publicados." />
      </div>
    );
  }

  const idx = Math.max(0, lugares.findIndex((l) => l.id === seleccionado));
  const lugar = lugares[idx];
  const mover = (d) => setSeleccionado(lugares[(idx + d + lugares.length) % lugares.length].id);
  const relacionadas = especies.filter((e) => e.lugares?.includes(lugar.id));
  // Si los datos no traen posición sobre el plano (p. ej. la API), se usan posiciones esquemáticas por orden.
  const lugaresPlano = lugares.map((l, i) => (l.posicionPlano ? l : { ...l, posicionPlano: POSICIONES_ESQUEMA[i % POSICIONES_ESQUEMA.length] }));

  return (
    <div className="container pb-5">
      <BandaTitulo titulo="Lugares de interés" texto={`${lugares.length} sectores del humedal.`} color="celeste" foto={foto} />

      <section id="mapa" className="mum-mapa-seccion rounded-5 p-4 p-lg-5 d-print-none" aria-labelledby="mapa-titulo">
        <h2 id="mapa-titulo" className="h1 mb-2">Mapa interactivo</h2>
        <p className="mum-mapa-seccion__sub mb-4">Toca un punto para ver el lugar y las especies que se pueden encontrar.</p>
        <div className="row g-4 align-items-start">
          <div className="col-lg-7">
            <MapaSatelital
              lugares={lugares}
              seleccionadoId={lugar.id}
              onSeleccionar={elegirEnMapa}
              respaldo={<MapaInteractivo lugares={lugaresPlano} seleccionadoId={lugar.id} onSeleccionar={elegirEnMapa} />}
            />
          </div>
          <div className="col-lg-5">
            <PanelLugar oscuro lugar={lugar} posicion={idx + 1} total={lugares.length} especies={relacionadas} onAnterior={() => mover(-1)} onSiguiente={() => mover(1)} />
          </div>
        </div>
      </section>

      <section className="mt-5">
        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <h2 className="h3 m-0">Recorrido sugerido</h2>
          <button type="button" className="btn btn-outline-primary rounded-pill d-print-none" onClick={() => window.print()}>
            Imprimir recorrido
          </button>
        </div>
        <p className="text-muted mt-2 mb-4">Los lugares en orden. Sin reservas ni registro.</p>
        <ol className="mum-recorrido">
          {lugares.map((l, i) => (
            <li
              key={marcado?.id === l.id ? `${l.id}-${marcado.n}` : l.id}
              className={`mum-recorrido__item${marcado?.id === l.id ? ' mum-recorrido__item--marcado' : ''}`}
            >
              <span className="mum-recorrido__num" aria-hidden="true">{i + 1}</span>
              <div className="mum-recorrido__cuerpo">
                <Link to={rutaLugar(l)} className="mum-recorrido__nombre">{l.nombre}</Link>
                {l.ubicacion?.url && (
                  <a className="mum-recorrido__mapa d-print-none" href={l.ubicacion.url} target="_blank" rel="noopener noreferrer">
                    Abrir en el mapa<span className="visually-hidden"> ({l.nombre})</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
