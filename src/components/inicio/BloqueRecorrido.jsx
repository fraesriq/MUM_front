import { Link, useNavigate } from 'react-router-dom';
import { rutaLugar } from '../../utils/categorias';
import MapaInteractivo from '../lugares/MapaInteractivo';

/** Recorrido de la portada: lista numerada + plano. Cada punto abre la ficha del lugar. */
export default function BloqueRecorrido({ lugares }) {
  const navigate = useNavigate();
  if (!lugares?.length) return null;
  return (
    <section aria-labelledby="recorrido-titulo">
      <h2 id="recorrido-titulo" className="h2">Un recorrido de {lugares.length} lugares</h2>
      <p className="text-muted">Camina a tu ritmo, sin reservas ni registro.</p>
      <div className="row g-4 align-items-center">
        <div className={lugares.some((l) => l.posicionPlano) ? 'col-lg-5' : 'col-lg-8'}>
          <ol className="mum-lista">
            {lugares.map((l) => (
              <li key={l.id}><Link to={rutaLugar(l)}>{l.nombre}</Link></li>
            ))}
          </ol>
          <Link to="/lugares" className="btn btn-primary rounded-pill mt-3">Abrir el plano interactivo</Link>
        </div>
        {lugares.some((l) => l.posicionPlano) && (
          <div className="col-lg-7">
            <MapaInteractivo lugares={lugares} seleccionadoId={null} onSeleccionar={(id) => navigate(`/lugares/${id}`)} />
            <p className="small text-muted mt-2 mb-0">Plano ilustrativo. Toca un punto para ver el lugar.</p>
          </div>
        )}
      </div>
    </section>
  );
}
