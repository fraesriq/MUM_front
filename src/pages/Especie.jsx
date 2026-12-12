import { useParams } from 'react-router-dom';
import { useDatos } from '../context/DatosContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { CATEGORIAS } from '../utils/categorias';
import VolverA from '../components/ui/VolverA';
import GrillaEspecies from '../components/catalogo/GrillaEspecies';
import DetalleEspecie from '../components/catalogo/DetalleEspecie';
import useDetalle from '../hooks/useDetalle';
import NoEncontrada from './NoEncontrada';

/** Ficha de especie (RF03, RF05, RF12). Sigue disponible para enlaces directos y compartidos. */
export default function Especie() {
  const { categoria, id } = useParams();
  const { especies } = useDatos();
  const base = especies.find((x) => x.id === id && x.categoria === categoria);
  const { ficha: e, cargando, error, noDisponible } = useDetalle('especie', base, categoria);
  useDocumentTitle(e?.nombreComun);
  if (!base || noDisponible) return <NoEncontrada />;

  const cat = CATEGORIAS[e.categoria];
  const otras = especies.filter((x) => x.categoria === e.categoria && x.id !== e.id).slice(0, 4);

  return (
    <div className="container pb-5">
      <VolverA to={`/${e.categoria}`}>Volver a {cat?.nombre.toLowerCase()}</VolverA>
      <div className="mt-1">
        <DetalleEspecie ficha={e} cargando={cargando} error={error} noDisponible={noDisponible} />
      </div>
      {otras.length > 0 && (
        <section className="mt-5">
          <h2 className="h4">Otras fichas de {cat?.nombre.toLowerCase()}</h2>
          <GrillaEspecies especies={otras} />
        </section>
      )}
    </div>
  );
}
