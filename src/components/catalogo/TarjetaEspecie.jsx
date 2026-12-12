import { Link } from 'react-router-dom';
import { CATEGORIAS, rutaEspecie } from '../../utils/categorias';
import ImagenFicha from '../ui/ImagenFicha';
import Insignia from '../ui/Insignia';

/**
 * Tarjeta de especie. Oculta lo que falta (foto, nombre científico) sin romper la grilla (RN02, RNF08).
 * Con onAbrir no navega: el nombre es un botón que abre la ficha dentro de la grilla.
 */
export default function TarjetaEspecie({ especie, onAbrir }) {
  const { nombreComun, nombreCientifico, categoria, foto, estado } = especie;
  const contenido = (titulo) => (
    <>
      <ImagenFicha foto={foto} categoria={categoria} alt={nombreComun} className="rounded-0" />
      <div className="p-3">
        <h3 className="h6 mb-1">{titulo}</h3>
        <p className="small text-muted mb-1">
          {CATEGORIAS[categoria]?.nombre}
          {nombreCientifico && <> · <em>{nombreCientifico}</em></>}
        </p>
        <Insignia estado={estado} />
      </div>
    </>
  );

  if (onAbrir) {
    return (
      <div className="mum-tarjeta mum-tarjeta--boton rounded-4 overflow-hidden position-relative">
        {contenido(
          <button type="button" id={`tarjeta-${especie.id}`} className="mum-tarjeta__abrir stretched-link" aria-expanded="false" onClick={() => onAbrir(especie.id)}>
            {nombreComun}
          </button>,
        )}
      </div>
    );
  }

  return (
    <Link to={rutaEspecie(especie)} className="mum-tarjeta rounded-4 overflow-hidden">
      {contenido(nombreComun)}
    </Link>
  );
}
