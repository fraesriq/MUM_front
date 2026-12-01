import { Link } from 'react-router-dom';
import ImagenFicha from '../ui/ImagenFicha';
import InsigniaPermiso from './InsigniaPermiso';

const ILUSTRACION = { aves: 'aves', 'otra-fauna': 'fauna', flora: 'flora' };

/** Tarjeta de la grilla del administrador: miniatura, título y estado. */
export default function TarjetaArchivoAdmin({ archivo, categoria }) {
  return (
    <Link to={`/admin/imagenes/${archivo.id_archivo}`} className="mum-tarjeta rounded-4 overflow-hidden">
      <ImagenFicha
        foto={archivo.url ? { url: archivo.url, alt: archivo.texto_alt } : null}
        categoria={ILUSTRACION[categoria?.slug] ?? 'flora'}
        alt={archivo.texto_alt || archivo.titulo}
        className="rounded-0"
      />
      <span className="d-block p-3 small">
        <strong className="d-block text-truncate" title={archivo.titulo}>{archivo.titulo}</strong>
        <span className="d-flex flex-wrap gap-1 mt-2 align-items-center">
          <InsigniaPermiso permiso={archivo.permiso} />
          {categoria && <span className="badge rounded-pill text-bg-light border">{categoria.nombre}</span>}
          {Boolean(archivo.en_galeria_general) && <span className="badge rounded-pill text-bg-light border">En galería</span>}
          {archivo.tipo !== 'foto' && <span className="badge rounded-pill text-bg-light border">{archivo.tipo}</span>}
        </span>
      </span>
    </Link>
  );
}
