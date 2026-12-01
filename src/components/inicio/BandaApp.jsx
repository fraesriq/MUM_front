import { Link } from 'react-router-dom';
import BotonTienda from '../ui/BotonTienda';

/** Teléfono dibujado con CSS: ilustra la app sin usar capturas que aún no existen. */
function TelefonoMock() {
  return (
    <div className="mum-telefono" aria-hidden="true">
      <div className="mum-telefono__barra" />
      <div className="mum-telefono__mapa"><i /><i /><i /></div>
      <div className="mum-telefono__fila" /><div className="mum-telefono__fila mum-telefono__fila--corta" />
      <div className="mum-telefono__nav"><i /><i /><i /><i /></div>
    </div>
  );
}

/** Difusión de la app móvil (RF07). Sin enlaces oficiales: "próximamente disponible" (RN06). */
export default function BandaApp({ app }) {
  if (!app?.descripcion && !app?.android && !app?.ios) return null;
  const beneficios = (app.beneficios ?? []).filter((b) => b?.titulo);
  return (
    <section className="mum-app rounded-5 p-4 p-md-5" aria-labelledby="app-titulo">
      <div className="row align-items-center g-4">
        <div className="col-lg-8">
          <h2 id="app-titulo" className="h2">Lleva el museo en tu bolsillo</h2>
          {app.descripcion && <p className="lead">{app.descripcion}</p>}
          {beneficios.length > 0 && (
            <ul className="list-inline mb-4">
              {beneficios.map((b) => <li key={b.titulo} className="list-inline-item mum-app__chip rounded-pill px-3 py-1 mb-2">{b.titulo}</li>)}
            </ul>
          )}
          <div className="d-flex flex-wrap gap-2">
            <BotonTienda nombre="Android" url={app.android} claro />
            <BotonTienda nombre="iOS" url={app.ios} claro />
          </div>
          <Link to="/aplicacion" className="d-inline-block mt-3 text-white fw-medium">Conocer la app →</Link>
        </div>
        <div className="col-lg-4 d-flex justify-content-center"><TelefonoMock /></div>
      </div>
    </section>
  );
}
