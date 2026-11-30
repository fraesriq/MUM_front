import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useCargaAdmin, { useCategoriasAdmin } from '../hooks/useCargaAdmin';
import { adminApi } from '../services/adminApi';
import Cargando from '../components/ui/Cargando';
import ImagenFicha from '../components/ui/ImagenFicha';
import FormArchivo, { cambiosEntre, valoresDesdeArchivo } from '../components/admin/FormArchivo';
import AsociacionesArchivo from '../components/admin/AsociacionesArchivo';
import InsigniaPermiso from '../components/admin/InsigniaPermiso';

/** Detalle de una imagen: editar metadatos, autorizar, asociar a fichas o eliminar. */
export default function AdminImagen() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { state } = useLocation();
  const categorias = useCategoriasAdmin();
  const archivo = useCargaAdmin(() => adminApi.archivos.obtener(id), [id]);
  const asociaciones = useCargaAdmin(() => adminApi.archivos.asociaciones(id), [id]);
  const [valores, setValores] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(state?.aviso ? { tipo: 'success', texto: state.aviso } : null);
  useDocumentTitle(archivo.datos ? `Imagen: ${archivo.datos.titulo}` : 'Imagen');

  useEffect(() => {
    if (archivo.datos) setValores(valoresDesdeArchivo(archivo.datos));
  }, [archivo.datos]);

  if (archivo.error) {
    return (
      <div className="container">
        <div className="alert alert-danger" role="alert">
          {archivo.error.estado === 404 ? 'La imagen no existe o fue eliminada.' : archivo.error.message}
        </div>
        <Link to="/admin/imagenes">← Volver al listado</Link>
      </div>
    );
  }
  if (!archivo.datos || !valores) return <Cargando texto="Cargando imagen…" />;

  const a = archivo.datos;
  const original = valoresDesdeArchivo(a);
  const cambios = cambiosEntre(original, valores);
  const hayCambios = Object.keys(cambios).length > 0;

  const guardar = async (extra = {}) => {
    const cuerpo = { ...cambios, ...extra };
    if (!Object.keys(cuerpo).length) return;
    setGuardando(true);
    setMensaje(null);
    try {
      await adminApi.archivos.actualizar(a.id_archivo, cuerpo);
      setMensaje({ tipo: 'success', texto: 'Cambios guardados.' });
      archivo.recargar();
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    // La BD no permite borrar un archivo asociado (FK RESTRICT): primero hay que quitar las asociaciones.
    const asociadas = (asociaciones.datos?.especies?.length ?? 0) + (asociaciones.datos?.lugares?.length ?? 0);
    if (asociadas) {
      setMensaje({ tipo: 'warning', texto: `Está asociada a ${asociadas} ficha(s). Quita esas asociaciones en "Dónde se usa" antes de eliminarla.` });
      return;
    }
    if (!window.confirm(`¿Eliminar "${a.titulo}"? Se borra el archivo de R2 y no se puede deshacer.`)) return;
    setGuardando(true);
    try {
      await adminApi.archivos.eliminar(a.id_archivo);
      navegar('/admin/imagenes', { replace: true });
    } catch (e) {
      setMensaje({ tipo: 'danger', texto: e.message });
      setGuardando(false);
    }
  };

  return (
    <div className="container">
      <Link to="/admin/imagenes" className="d-inline-block mb-3">← Volver al listado</Link>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h1 className="h3 m-0 me-2">{a.titulo}</h1>
        <InsigniaPermiso permiso={a.permiso} />
        <span className="small text-muted">#{a.id_archivo} · {a.tipo}</span>
      </div>

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo} py-2`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
          {mensaje.texto}
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-5">
          <ImagenFicha foto={a.url ? { url: a.url, alt: a.texto_alt, credito: a.credito } : null} alt={a.texto_alt || a.titulo} mostrarCredito />
          <p className="small text-muted mt-2 text-break">Ruta en R2: {a.ruta}</p>
          {a.url && (
            <a href={a.url} target="_blank" rel="noreferrer" className="small">Abrir original en otra pestaña</a>
          )}
          <div className="d-flex flex-wrap gap-2 mt-3">
            {a.permiso !== 'autorizado' && (
              <button type="button" className="btn btn-success rounded-pill" disabled={guardando} onClick={() => guardar({ permiso: 'autorizado' })}>
                Autorizar
              </button>
            )}
            {a.permiso !== 'rechazado' && (
              <button type="button" className="btn btn-outline-danger rounded-pill" disabled={guardando} onClick={() => guardar({ permiso: 'rechazado' })}>
                Rechazar
              </button>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          <section className="mum-admin__panel rounded-4 p-3 p-md-4 mb-4" aria-labelledby="t-datos">
            <h2 id="t-datos" className="h5">Datos de la imagen</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                guardar();
              }}
            >
              <FormArchivo valores={valores} onCambio={setValores} categorias={categorias} deshabilitado={guardando} />
              <div className="d-flex flex-wrap gap-2 mt-4">
                <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={guardando || !hayCambios}>
                  {guardando ? 'Guardando…' : 'Guardar cambios'}
                </button>
                <button type="button" className="btn btn-outline-primary rounded-pill" disabled={guardando || !hayCambios} onClick={() => setValores(original)}>
                  Descartar
                </button>
                <button type="button" className="btn btn-link text-danger ms-auto" disabled={guardando} onClick={eliminar}>
                  Eliminar imagen
                </button>
              </div>
            </form>
          </section>

          <section className="mum-admin__panel rounded-4 p-3 p-md-4" aria-labelledby="t-asoc">
            <h2 id="t-asoc" className="h5">Dónde se usa</h2>
            <p className="small text-muted">Asocia la imagen a fichas de especies o lugares. La portada es la foto principal de la ficha.</p>
            {asociaciones.error ? (
              <div className="alert alert-warning py-2">No se pudieron cargar las asociaciones: {asociaciones.error.message}</div>
            ) : !asociaciones.datos ? (
              <Cargando texto="Cargando asociaciones…" />
            ) : (
              <AsociacionesArchivo archivo={a} asociaciones={asociaciones.datos} onCambio={asociaciones.recargar} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
