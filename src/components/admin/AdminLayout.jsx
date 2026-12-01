import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import ErrorBoundary from '../layout/ErrorBoundary';
import '../../styles/admin.css';

/** Marco del administrador: sin el menú público, con acceso rápido a listar y subir. */
export default function AdminLayout() {
  const { pathname } = useLocation();
  return (
    <div className="d-flex flex-column min-vh-100 mum-admin">
      <header className="mum-admin__barra">
        <div className="container d-flex flex-wrap align-items-center gap-3 py-2">
          <Link to="/admin/imagenes" className="mum-admin__marca text-decoration-none">
            MUM · Administrador de imágenes
          </Link>
          <nav aria-label="Administrador" className="d-flex gap-2 ms-auto">
            <NavLink end to="/admin/imagenes" className="btn btn-sm btn-outline-light rounded-pill">
              Imágenes
            </NavLink>
            <NavLink to="/admin/imagenes/nueva" className="btn btn-sm btn-turquesa rounded-pill">
              Subir imagen
            </NavLink>
            <Link to="/" className="btn btn-sm btn-link text-white">
              Ver sitio
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido" className="flex-grow-1 py-4">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
