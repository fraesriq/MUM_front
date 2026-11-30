import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useCargaAdmin, { useCategoriasAdmin } from '../hooks/useCargaAdmin';
import { adminApi } from '../services/adminApi';
import BandaTitulo from '../components/ui/BandaTitulo';
import Cargando from '../components/ui/Cargando';
import EstadoVacio from '../components/ui/EstadoVacio';
import TarjetaArchivoAdmin from '../components/admin/TarjetaArchivoAdmin';

const POR_PAGINA = 24;

/** Listado del administrador: filtros en la URL (se pueden compartir y sobreviven a recargar). */
export default function AdminImagenes() {
  useDocumentTitle('Administrador de imágenes');
  const [params, setParams] = useSearchParams();
  const categorias = useCategoriasAdmin();
  const filtros = {
    permiso: params.get('permiso') || '',
    categoria: params.get('categoria') || '',
    tipo: params.get('tipo') || '',
    q: params.get('q') || '',
    page: Number(params.get('page')) || 1,
  };
  const [busqueda, setBusqueda] = useState(filtros.q);
  const clave = params.toString();
  const { datos, cargando, error, recargar } = useCargaAdmin(() => adminApi.archivos.listar({ ...filtros, limit: POR_PAGINA }), [clave]);

  const aplicar = (cambios) => {
    const siguiente = { ...filtros, page: 1, ...cambios };
    setParams(Object.fromEntries(Object.entries(siguiente).filter(([k, v]) => v && !(k === 'page' && v === 1))));
  };
  const porId = Object.fromEntries(categorias.map((c) => [c.id_categoria, c]));
  const paginas = datos ? Math.max(1, Math.ceil(datos.total / POR_PAGINA)) : 1;

  return (
    <div className="container">
      <BandaTitulo titulo="Imágenes" texto="Revisa, autoriza y asocia las fotos del museo." color="marino">
        <Link to="/admin/imagenes/nueva" className="btn btn-turquesa rounded-pill">Subir imagen</Link>
      </BandaTitulo>

      <form
        className="row g-2 align-items-end mb-4"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          aplicar({ q: busqueda.trim() });
        }}
      >
        <div className="col-md-4">
          <label className="form-label small" htmlFor="f-q">Buscar por título</label>
          <input id="f-q" type="search" className="form-control" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Ej: garza" />
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small" htmlFor="f-permiso">Permiso</label>
          <select id="f-permiso" className="form-select" value={filtros.permiso} onChange={(e) => aplicar({ permiso: e.target.value })}>
            <option value="">Todos</option>
            <option value="pendiente">Pendiente</option>
            <option value="autorizado">Autorizado</option>
            <option value="rechazado">Rechazado</option>
          </select>
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small" htmlFor="f-categoria">Categoría</label>
          <select id="f-categoria" className="form-select" value={filtros.categoria} onChange={(e) => aplicar({ categoria: e.target.value })}>
            <option value="">Todas</option>
            {categorias.map((c) => (
              <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
            ))}
            <option value="ninguna">Sin categoría</option>
          </select>
        </div>
        <div className="col-6 col-md-2">
          <label className="form-label small" htmlFor="f-tipo">Tipo</label>
          <select id="f-tipo" className="form-select" value={filtros.tipo} onChange={(e) => aplicar({ tipo: e.target.value })}>
            <option value="">Todos</option>
            <option value="foto">Foto</option>
            <option value="video">Video</option>
            <option value="plano">Plano</option>
            <option value="logo">Logo</option>
          </select>
        </div>
        <div className="col-6 col-md-2 d-flex gap-2">
          <button type="submit" className="btn btn-primary rounded-pill flex-grow-1">Buscar</button>
          <button type="button" className="btn btn-outline-primary rounded-pill" onClick={() => { setBusqueda(''); setParams({}); }} title="Quitar filtros">
            ✕
          </button>
        </div>
      </form>

      {error ? (
        <div className="alert alert-danger d-flex flex-wrap gap-2 align-items-center" role="alert">
          <span className="me-auto">{error.message}</span>
          <button type="button" className="btn btn-sm btn-outline-danger rounded-pill" onClick={recargar}>Reintentar</button>
        </div>
      ) : cargando && !datos ? (
        <Cargando texto="Cargando imágenes…" />
      ) : !datos?.items?.length ? (
        <EstadoVacio titulo="No hay imágenes con estos filtros." />
      ) : (
        <>
          <p className="small text-muted" aria-live="polite">
            {datos.total} {datos.total === 1 ? 'imagen' : 'imágenes'} · página {filtros.page} de {paginas}
            {cargando && ' · actualizando…'}
          </p>
          <div className="row g-3 row-cols-2 row-cols-md-3 row-cols-lg-4 row-cols-xl-6">
            {datos.items.map((a) => (
              <div className="col" key={a.id_archivo}>
                <TarjetaArchivoAdmin archivo={a} categoria={porId[a.id_categoria]} />
              </div>
            ))}
          </div>
          {paginas > 1 && (
            <nav className="d-flex justify-content-center gap-2 my-4" aria-label="Páginas">
              <button type="button" className="btn btn-outline-primary rounded-pill" disabled={filtros.page <= 1} onClick={() => aplicar({ page: filtros.page - 1 })}>
                Anterior
              </button>
              <button type="button" className="btn btn-outline-primary rounded-pill" disabled={filtros.page >= paginas} onClick={() => aplicar({ page: filtros.page + 1 })}>
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
