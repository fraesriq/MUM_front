import { Link } from 'react-router-dom';
import { useDatos } from '../../context/DatosContext';
import { CATEGORIAS, rutaEspecie, rutaLugar } from '../../utils/categorias';
import ImagenFicha from '../ui/ImagenFicha';
import Insignia from '../ui/Insignia';
import EnlaceCopiable from '../ui/EnlaceCopiable';
import Cargando from '../ui/Cargando';

/**
 * Contenido de una ficha de especie (RF03, RF05, RF12). Cada campo vacío se oculta (RN02).
 * Lo usan la página /biodiversidad/:categoria/:id y la tarjeta expandida de los listados.
 *
 * @param {'h1'|'h2'} [props.nivelTitulo]  h1 en la página propia, h2 dentro de un listado.
 */
export default function DetalleEspecie({ ficha: e, cargando, error, noDisponible, nivelTitulo = 'h1', idTitulo }) {
  const { lugares } = useDatos();
  const Titulo = nivelTitulo;
  const cat = CATEGORIAS[e.categoria];
  const dondeVerla = lugares.filter((l) => e.lugares?.includes(l.id));
  const filas = [
    ['Categoría', cat?.nombre],
    ['Código de ficha', e.id],
    ['Nombre científico', e.nombreCientifico && <em>{e.nombreCientifico}</em>],
    ...(e.atributos ?? []).filter((a) => a?.k && a?.v).map((a) => [a.k, a.v]),
    ['Fuente', e.fuente || 'Pendiente'],
  ].filter(([, v]) => Boolean(v));

  return (
    <div className="row g-4">
      <div className="col-md-5">
        <ImagenFicha foto={e.foto} categoria={e.categoria} alt={e.nombreComun} mostrarCredito />
      </div>
      <div className="col-md-7">
        <Titulo className="h2" id={idTitulo} tabIndex={idTitulo ? -1 : undefined}>{e.nombreComun}</Titulo>
        <Insignia estado={e.estado} />
        {cargando && !e.descripcion && <Cargando />}
        {error && !noDisponible && <p className="small text-muted mt-2">No se pudo cargar el detalle completo. Se muestra la información disponible.</p>}
        {e.descripcion && <p className="mt-3">{e.descripcion}</p>}
        <div className="table-responsive">
          <table className="table align-middle">
            <tbody>
              {filas.map(([k, v]) => (
                <tr key={k}><th scope="row" className="fw-medium text-muted w-50">{k}</th><td>{v}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {dondeVerla.length > 0 && (
          <>
            <Titulo className="h6">Dónde se puede ver</Titulo>
            <div className="d-flex flex-wrap gap-2 mb-3">
              {dondeVerla.map((l) => (
                <Link key={l.id} to={rutaLugar(l)} className="mum-chip btn btn-sm rounded-pill">{l.nombre}</Link>
              ))}
            </div>
          </>
        )}
        <EnlaceCopiable ruta={rutaEspecie(e)} />
      </div>
    </div>
  );
}
