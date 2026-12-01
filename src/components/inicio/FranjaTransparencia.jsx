import { Link } from 'react-router-dom';

/** Refuerza la confianza: fuentes y autores visibles (RF12, RN01, RN05). */
export default function FranjaTransparencia() {
  return (
    <aside className="mum-nota rounded-5 p-4 d-flex flex-wrap gap-3 align-items-center justify-content-between" aria-label="Fuentes y autores">
      <div>
        <h2 className="h5 mb-1">Contenido con fuente y autor</h2>
        <p className="mb-0">Cada ficha y cada foto muestra su procedencia y si ya fue aprobada por la contraparte.</p>
      </div>
      <Link to="/creditos" className="btn btn-outline-primary rounded-pill">Ver créditos y procedencia</Link>
    </aside>
  );
}
