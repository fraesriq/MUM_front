import { Link } from 'react-router-dom';

/** Resumen de "Información para visitantes" (RF08). La historia no se mezcla aquí (RN04). */
export default function BloqueVisita({ visita }) {
  const recomendaciones = (visita?.recomendaciones ?? []).slice(0, 3);
  const si = (visita?.normas?.si ?? []).slice(0, 2);
  const no = (visita?.normas?.no ?? []).slice(0, 2);
  const canales = (visita?.canales ?? []).filter((c) => c?.nombre && c?.url).slice(0, 3);

  return (
    <section aria-labelledby="visita-titulo">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h2 id="visita-titulo" className="h2 mb-1">Antes de visitar</h2>
          <p className="text-muted mb-0">Lo esencial para disfrutar y cuidar el humedal.</p>
        </div>
        <Link to="/visita" className="btn btn-outline-primary rounded-pill">Ver información completa</Link>
      </div>
      <div className="row g-3">
        <div className="col-md-4">
          <div className="mum-tarjeta rounded-5 p-4 h-100">
            <h3 className="h5">Recomendaciones</h3>
            {recomendaciones.length ? (
              <ul className="mb-0 ps-3">{recomendaciones.map((r) => <li key={r}>{r}</li>)}</ul>
            ) : (
              <p className="mb-0 text-muted">Pendientes de aprobación de la contraparte.</p>
            )}
          </div>
        </div>
        <div className="col-md-4">
          <div className="mum-tarjeta rounded-5 p-4 h-100">
            <h3 className="h5">Cuidemos el humedal</h3>
            {si.length + no.length > 0 ? (
              <ul className="list-unstyled mb-0">
                {si.map((t) => <li key={t} className="d-flex gap-2 mb-1"><span aria-hidden="true" className="fw-bold">✓</span><span><span className="visually-hidden">Sí: </span>{t}</span></li>)}
                {no.map((t) => <li key={t} className="d-flex gap-2 mb-1"><span aria-hidden="true" className="fw-bold">✕</span><span><span className="visually-hidden">No: </span>{t}</span></li>)}
              </ul>
            ) : (
              <p className="mb-0 text-muted">Normas pendientes de aprobación.</p>
            )}
          </div>
        </div>
        <div className="col-md-4">
          <div className="mum-tarjeta rounded-5 p-4 h-100">
            <h3 className="h5">Canales oficiales</h3>
            {canales.length ? (
              <ul className="mb-0 ps-3">{canales.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.nombre}</a></li>)}</ul>
            ) : (
              <p className="mb-0 text-muted">Por confirmar.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
