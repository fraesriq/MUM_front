import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useCategoriasAdmin } from '../hooks/useCargaAdmin';
import { adminApi, TAMANO_MAXIMO } from '../services/adminApi';
import { formatoTamano, optimizarImagen, tituloDesdeNombre } from '../utils/imagen';
import BandaTitulo from '../components/ui/BandaTitulo';
import FormArchivo, { cuerpoDesdeValores } from '../components/admin/FormArchivo';

const TIPOS_ACEPTADOS = 'image/jpeg,image/png,image/webp,image/avif';
const ETAPAS = {
  optimizando: 'Optimizando la imagen…',
  autorizando: 'Pidiendo autorización de carga…',
  subiendo: 'Subiendo a R2…',
  confirmando: 'Registrando en la base de datos…',
};
const VACIO = { tipo: 'foto', titulo: '', texto_alt: '', credito: '', id_categoria: '', permiso: 'pendiente', en_galeria_general: false, orden_galeria: '' };

/** Subida de una imagen nueva: optimiza, sube a R2 y registra los metadatos (RN05). */
export default function AdminImagenNueva() {
  useDocumentTitle('Subir imagen');
  const navegar = useNavigate();
  const categorias = useCategoriasAdmin();
  const [archivo, setArchivo] = useState(null);
  const [vista, setVista] = useState(null);
  const [optimizar, setOptimizar] = useState(true);
  const [valores, setValores] = useState(VACIO);
  const [etapa, setEtapa] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!archivo) return undefined;
    const url = URL.createObjectURL(archivo);
    setVista(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const elegir = (e) => {
    const elegido = e.target.files?.[0];
    setError(null);
    if (!elegido) return;
    setArchivo(elegido);
    setValores((v) => ({ ...v, titulo: v.titulo || tituloDesdeNombre(elegido.name) }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!archivo) return;
    setError(null);
    try {
      let final = archivo;
      if (optimizar) {
        setEtapa('optimizando');
        final = await optimizarImagen(archivo);
      }
      if (final.size > TAMANO_MAXIMO) throw new Error(`La imagen pesa ${formatoTamano(final.size)}; el máximo es 10 MB. Activa la optimización o usa una versión más liviana.`);
      const creado = await adminApi.archivos.subir(final, { tipo: 'foto', ...cuerpoDesdeValores(valores) }, setEtapa);
      navegar(`/admin/imagenes/${creado.id_archivo}`, { replace: true, state: { aviso: 'Imagen subida correctamente.' } });
    } catch (err) {
      setError(err.message);
      setEtapa(null);
    }
  };

  const ocupado = Boolean(etapa);

  return (
    <div className="container">
      <BandaTitulo titulo="Subir imagen" texto="Toda imagen necesita crédito y texto alternativo. Queda pendiente hasta que se autorice." color="turquesa" />
      <Link to="/admin/imagenes" className="d-inline-block mb-3">← Volver al listado</Link>

      <form onSubmit={enviar} className="row g-4">
        <div className="col-lg-5">
          <label className="mum-admin__soltar rounded-4 d-flex flex-column align-items-center justify-content-center text-center p-3" htmlFor="archivo">
            {vista ? (
              <img src={vista} alt="Vista previa de la imagen elegida" className="img-fluid rounded-3" />
            ) : (
              <span>
                <strong className="d-block">Elige una imagen</strong>
                <span className="small text-muted">JPG, PNG, WebP o AVIF · máximo 10 MB</span>
              </span>
            )}
          </label>
          <input id="archivo" type="file" accept={TIPOS_ACEPTADOS} className="form-control mt-2" onChange={elegir} disabled={ocupado} required />
          {archivo && (
            <p className="small text-muted mt-2 mb-1">
              {archivo.name} · {formatoTamano(archivo.size)}
            </p>
          )}
          <div className="form-check">
            <input id="optimizar" className="form-check-input" type="checkbox" checked={optimizar} onChange={(e) => setOptimizar(e.target.checked)} disabled={ocupado} />
            <label className="form-check-label small" htmlFor="optimizar">Optimizar antes de subir (máx. 2400 px, WebP)</label>
          </div>
        </div>

        <div className="col-lg-7">
          <FormArchivo valores={valores} onCambio={setValores} categorias={categorias} deshabilitado={ocupado} />
          {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
          <div className="d-flex flex-wrap gap-2 align-items-center mt-4">
            <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={ocupado || !archivo}>
              {ocupado ? 'Subiendo…' : 'Subir imagen'}
            </button>
            {etapa && (
              <span className="small d-flex align-items-center gap-2" role="status">
                <span className="spinner-border spinner-border-sm" aria-hidden="true" /> {ETAPAS[etapa]}
              </span>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
