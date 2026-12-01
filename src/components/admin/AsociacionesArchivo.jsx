import { useState } from 'react';
import { adminApi } from '../../services/adminApi';
import useCargaAdmin from '../../hooks/useCargaAdmin';
import EstadoVacio from '../ui/EstadoVacio';

const RECURSOS = {
  especies: { titulo: 'Especies', id: 'id_especie', nombre: 'nombre_comun', portada: 'es_portada_ficha', texto: 'portada de la ficha' },
  lugares: { titulo: 'Lugares', id: 'id_lugar', nombre: 'nombre', portada: 'es_portada_lugar', texto: 'portada del lugar' },
};

/** Vincula un archivo con fichas de especies y lugares (tablas especie_archivo / lugar_archivo). */
export default function AsociacionesArchivo({ archivo, asociaciones, onCambio }) {
  return (
    <div className="d-grid gap-4">
      {Object.keys(RECURSOS).map((recurso) => (
        <BloqueAsociaciones
          key={recurso}
          recurso={recurso}
          archivo={archivo}
          actuales={asociaciones?.[recurso] ?? []}
          onCambio={onCambio}
        />
      ))}
    </div>
  );
}

function BloqueAsociaciones({ recurso, archivo, actuales, onCambio }) {
  const cfg = RECURSOS[recurso];
  const opciones = useCargaAdmin(() => (recurso === 'especies' ? adminApi.especies() : adminApi.lugares()), [recurso]);
  const [nueva, setNueva] = useState({ id: '', portada: false, orden: 0 });
  const [todas, setTodas] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);

  const ejecutar = async (accion) => {
    setOcupado(true);
    setError(null);
    try {
      await accion();
      onCambio();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const guardar = (idFicha, portada, orden) =>
    ejecutar(() => adminApi.asociar(recurso, idFicha, archivo.id_archivo, { [cfg.portada]: portada, orden_carrusel: Number(orden) || 0 }));

  const yaAsociadas = new Set(actuales.map((a) => a[cfg.id]));
  const disponibles = (opciones.datos ?? [])
    .filter((f) => !yaAsociadas.has(f[cfg.id]))
    .filter((f) => todas || recurso !== 'especies' || !archivo.id_categoria || f.id_categoria === archivo.id_categoria)
    .sort((a, b) => String(a[cfg.nombre]).localeCompare(String(b[cfg.nombre]), 'es'));

  return (
    <section aria-labelledby={`asoc-${recurso}`}>
      <h3 id={`asoc-${recurso}`} className="h6 text-uppercase text-muted">{cfg.titulo}</h3>
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      {actuales.length ? (
        <ul className="list-group mb-3">
          {actuales.map((a) => (
            <li key={a[cfg.id]} className="list-group-item d-flex flex-wrap align-items-center gap-3">
              <span className="me-auto fw-medium">{a[cfg.nombre]}</span>
              <div className="form-check form-switch m-0">
                <input
                  id={`portada-${recurso}-${a[cfg.id]}`}
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  disabled={ocupado}
                  checked={a[cfg.portada]}
                  onChange={(e) => guardar(a[cfg.id], e.target.checked, a.orden_carrusel)}
                />
                <label className="form-check-label small" htmlFor={`portada-${recurso}-${a[cfg.id]}`}>Portada</label>
              </div>
              <label className="small d-flex align-items-center gap-1">
                Orden
                <input
                  type="number"
                  min={0}
                  max={65535}
                  className="form-control form-control-sm mum-admin__orden"
                  disabled={ocupado}
                  defaultValue={a.orden_carrusel}
                  onBlur={(e) => Number(e.target.value) !== a.orden_carrusel && guardar(a[cfg.id], a[cfg.portada], e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger rounded-pill"
                disabled={ocupado}
                onClick={() => ejecutar(() => adminApi.desasociar(recurso, a[cfg.id], archivo.id_archivo))}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small text-muted">Sin {cfg.titulo.toLowerCase()} asociadas.</p>
      )}

      {opciones.error ? (
        <div className="alert alert-warning py-2">No se pudo cargar la lista de {cfg.titulo.toLowerCase()}: {opciones.error.message}</div>
      ) : !opciones.cargando && !(opciones.datos ?? []).length ? (
        <EstadoVacio titulo={`Aún no hay ${cfg.titulo.toLowerCase()} en la base de datos.`} />
      ) : (
        <form
          className="row g-2 align-items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nueva.id) return;
            guardar(Number(nueva.id), nueva.portada, nueva.orden).then((ok) => ok && setNueva({ id: '', portada: false, orden: 0 }));
          }}
        >
          <div className="col-md-6">
            <label className="form-label small" htmlFor={`nueva-${recurso}`}>Asociar a</label>
            <select
              id={`nueva-${recurso}`}
              className="form-select form-select-sm"
              disabled={ocupado || opciones.cargando}
              value={nueva.id}
              onChange={(e) => setNueva({ ...nueva, id: e.target.value })}
            >
              <option value="">{opciones.cargando ? 'Cargando…' : 'Elige una opción'}</option>
              {disponibles.map((f) => (
                <option key={f[cfg.id]} value={f[cfg.id]}>
                  {f[cfg.nombre]}{f.estado && f.estado !== 'aprobado' ? ` (${f.estado})` : ''}
                </option>
              ))}
            </select>
            {recurso === 'especies' && archivo.id_categoria && (
              <div className="form-check mt-1">
                <input id="asoc-todas" className="form-check-input" type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
                <label className="form-check-label small" htmlFor="asoc-todas">Ver especies de todas las categorías</label>
              </div>
            )}
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small" htmlFor={`orden-${recurso}`}>Orden</label>
            <input
              id={`orden-${recurso}`}
              type="number"
              min={0}
              max={65535}
              className="form-control form-control-sm"
              value={nueva.orden}
              onChange={(e) => setNueva({ ...nueva, orden: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <div className="form-check form-switch mb-1">
              <input
                id={`portada-nueva-${recurso}`}
                className="form-check-input"
                type="checkbox"
                role="switch"
                checked={nueva.portada}
                onChange={(e) => setNueva({ ...nueva, portada: e.target.checked })}
              />
              <label className="form-check-label small" htmlFor={`portada-nueva-${recurso}`} title={`Usar como ${cfg.texto}`}>Portada</label>
            </div>
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-sm btn-primary rounded-pill w-100" disabled={ocupado || !nueva.id}>
              Asociar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
