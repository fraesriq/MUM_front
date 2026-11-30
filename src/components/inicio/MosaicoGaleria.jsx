import { Link } from 'react-router-dom';
import ImagenFicha from '../ui/ImagenFicha';

const ilustracion = (c) => (c === 'paisaje' ? 'flora' : c);

/** Vista previa de la galería (RF05). Solo aparece si hay fotos. */
export default function MosaicoGaleria({ fotos }) {
  const lista = (fotos ?? []).slice(0, 5);
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="galeria-titulo">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h2 id="galeria-titulo" className="h2 mb-1">Galería</h2>
          <p className="text-muted mb-0">Fotografías autorizadas, siempre con su autor.</p>
        </div>
        <Link to="/galeria" className="btn btn-outline-primary rounded-pill">Ver toda la galería</Link>
      </div>
      <div className="mum-mosaico">
        {lista.map((f, i) => (
          <Link key={f.id ?? i} to="/galeria" className={`mum-mosaico__item${i === 0 ? ' mum-mosaico__item--grande' : ''} rounded-4 overflow-hidden`} aria-label={`Abrir galería: ${f.alt ?? 'foto del humedal'}`}>
            <ImagenFicha foto={f} categoria={ilustracion(f.categoria)} alt={f.alt ?? 'Foto del humedal'} proporcion="1x1" className="h-100" />
          </Link>
        ))}
      </div>
    </section>
  );
}
