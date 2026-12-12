import { useDatos } from '../context/DatosContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import BandaTitulo from '../components/ui/BandaTitulo';

/** Aplicación móvil (RF07). La app está en desarrollo: solo se muestra el aviso, sin botones de tienda (RN06). */
export default function Aplicacion() {
  const { app } = useDatos();
  useDocumentTitle('Aplicación móvil');
  const beneficios = (app.beneficios ?? []).filter((b) => b?.titulo);

  return (
    <div className="container pb-5">
      <BandaTitulo titulo="Aplicación móvil" texto={app.descripcion ?? 'Acompaña tu recorrido por el humedal.'} color="turquesa" />
      {beneficios.length > 0 && (
        <div className="row g-3 mb-4">
          {beneficios.map((b) => (
            <div className="col-md-4" key={b.titulo}>
              <div className="mum-tarjeta rounded-5 p-4">
                <h2 className="h5">{b.titulo}</h2>
                {b.texto && <p className="mb-0">{b.texto}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
