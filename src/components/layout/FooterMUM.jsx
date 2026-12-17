import { useState } from 'react';
import { Link } from 'react-router-dom';

/** Pie de página. Sin textos fijos del humedal: todo viene por props (RF10). */
export default function FooterMUM({ territorio, canales = [] }) {
  const [logoFalla, setLogoFalla] = useState(false);
  const logo = territorio?.logoOscuro;
  const canalesValidos = (canales ?? []).filter((c) => c?.nombre && c?.url);
  const volverArriba = () => {
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' });
  };

  return (
    <footer className="mum-footer d-print-none mt-5 pb-4 rounded-top-5 overflow-hidden">
      <div className="mum-footer__franja" aria-hidden="true"><i /><i /><i /></div>
      <div className="container pt-5">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            {logo?.src && !logoFalla ? (
              <img src={logo.src} alt={logo.alt || territorio.nombre} height="40" onError={() => setLogoFalla(true)} />
            ) : (
              <strong className="text-white fs-5">{territorio?.nombre}</strong>
            )}
            {territorio?.territorio && <p className="mt-3 mb-0">{territorio.territorio}</p>}
          </div>

          <nav className="col-6 col-md-4 col-lg-2" aria-labelledby="pie-biodiversidad">
            <h2 id="pie-biodiversidad" className="mum-footer__titulo">Biodiversidad</h2>
            <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
              <li><Link to="/aves">Aves</Link></li>
              <li><Link to="/fauna">Otra fauna</Link></li>
              <li><Link to="/flora">Flora</Link></li>
            </ul>
          </nav>

          <nav className="col-6 col-md-4 col-lg-2" aria-labelledby="pie-explora">
            <h2 id="pie-explora" className="mum-footer__titulo">Explora</h2>
            <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
              <li><Link to="/lugares">Lugares</Link></li>
              <li><Link to="/lugares#mapa">Mapa interactivo</Link></li>
              <li><Link to="/aplicacion">Aplicación</Link></li>
            </ul>
          </nav>

          <nav className="col-12 col-md-4 col-lg-4" aria-labelledby="pie-visita">
            <h2 id="pie-visita" className="mum-footer__titulo">Visita</h2>
            <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
              <li><Link to="/visita">Información para visitantes</Link></li>
              <li><Link to="/privacidad">Privacidad</Link></li>
              {canalesValidos.map((c) => (
                <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.nombre}</a></li>
              ))}
            </ul>
          </nav>
        </div>
        <hr className="border-light opacity-25 my-4" />
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <p className="small mb-0">© {new Date().getFullYear()} {territorio?.nombre}</p>
          <button type="button" className="mum-footer__arriba" onClick={volverArriba}>
            <span aria-hidden="true">↑</span> Volver arriba
          </button>
        </div>
      </div>
    </footer>
  );
}
