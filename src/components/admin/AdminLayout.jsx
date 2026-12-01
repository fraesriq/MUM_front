import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../layout/ErrorBoundary';
import Cargando from '../ui/Cargando';
import LoginAdmin from './LoginAdmin';
import { adminApi, EVENTO_SESION_EXPIRADA } from '../../services/adminApi';
import '../../styles/admin.css';

/**
 * Marco del administrador. Sin sesión muestra el login; con sesión, el menú del
 * administrador y la página pedida. Si la sesión vence, vuelve al login.
 */
export default function AdminLayout() {
  const { pathname } = useLocation();
  const [sesion, setSesion] = useState({ cargando: true, usuario: null, aviso: null, error: null });

  const comprobar = useCallback(() => {
    setSesion((s) => ({ ...s, cargando: true, error: null }));
    adminApi.auth
      .yo()
      .then((usuario) => setSesion({ cargando: false, usuario, aviso: null, error: null }))
      .catch((error) => setSesion({ cargando: false, usuario: null, aviso: null, error: error.estado === 401 ? null : error }));
  }, []);

  useEffect(() => {
    comprobar();
    const expirada = () => setSesion({ cargando: false, usuario: null, aviso: 'Tu sesión terminó. Ingresa de nuevo.', error: null });
    window.addEventListener(EVENTO_SESION_EXPIRADA, expirada);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, expirada);
  }, [comprobar]);

  const salir = async () => {
    await adminApi.auth.logout().catch(() => {});
    setSesion({ cargando: false, usuario: null, aviso: null, error: null });
  };

  let contenido;
  if (sesion.cargando) contenido = <Cargando texto="Verificando sesión…" />;
  else if (sesion.error)
    contenido = (
      <div className="container py-5">
        <div className="alert alert-danger d-flex flex-wrap gap-2 align-items-center" role="alert">
          <span className="me-auto">{sesion.error.message}</span>
          <button type="button" className="btn btn-sm btn-outline-danger rounded-pill" onClick={comprobar}>Reintentar</button>
        </div>
      </div>
    );
  else if (!sesion.usuario)
    contenido = <LoginAdmin aviso={sesion.aviso} onIngreso={(usuario) => setSesion({ cargando: false, usuario, aviso: null, error: null })} />;
  else
    contenido = (
      <ErrorBoundary key={pathname}>
        <Outlet context={{ usuario: sesion.usuario }} />
      </ErrorBoundary>
    );

  return (
    <div className="d-flex flex-column min-vh-100 mum-admin">
      <header className="mum-admin__barra">
        <div className="container d-flex flex-wrap align-items-center gap-3 py-2">
          <Link to="/admin/imagenes" className="mum-admin__marca text-decoration-none">
            MUM · Administrador de imágenes
          </Link>
          {sesion.usuario && (
            <nav aria-label="Administrador" className="d-flex flex-wrap align-items-center gap-2 ms-auto">
              <NavLink end to="/admin/imagenes" className="btn btn-sm btn-outline-light rounded-pill">Imágenes</NavLink>
              <NavLink to="/admin/imagenes/nueva" className="btn btn-sm btn-turquesa rounded-pill">Subir imagen</NavLink>
              <span className="small ms-2" title={sesion.usuario.email}>
                {sesion.usuario.nombre} · {sesion.usuario.rol}
              </span>
              <button type="button" className="btn btn-sm btn-link text-white" onClick={salir}>Cerrar sesión</button>
            </nav>
          )}
        </div>
      </header>
      <main id="contenido" className="flex-grow-1 py-4">{contenido}</main>
    </div>
  );
}
