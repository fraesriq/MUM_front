import { Link } from 'react-router-dom';
import { useDatos } from '../context/DatosContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
<<<<<<< HEAD
import { CATEGORIAS, rutaEspecie } from '../utils/categorias';
import VideoPlayer from '../components/media/VideoPlayer';
import TarjetaAcceso from '../components/ui/TarjetaAcceso';
import CarruselHorizontal from '../components/ui/CarruselHorizontal';
import ImagenFicha from '../components/ui/ImagenFicha';
import Revelar from '../components/inicio/Revelar';
import SeccionSobre from '../components/inicio/SeccionSobre';
import BloqueRecorrido from '../components/inicio/BloqueRecorrido';
import MosaicoGaleria from '../components/inicio/MosaicoGaleria';
import BloqueVisita from '../components/inicio/BloqueVisita';
import BandaApp from '../components/inicio/BandaApp';
import BloqueEditorial from '../components/inicio/BloqueEditorial';
import FranjaTransparencia from '../components/inicio/FranjaTransparencia';
=======
import { rutaEspecie, rutaLugar } from '../utils/categorias';
import VideoPlayer from '../components/media/VideoPlayer';
import TarjetaAcceso from '../components/ui/TarjetaAcceso';
import GaleriaExpansion from '../components/ui/GaleriaExpansion';
>>>>>>> f6d09d9218d2bc77889274fa3ace076d4036a0ba

/** Portada (RF01). Cada bloque se oculta solo si no tiene datos (RNF08, RF10). */
export default function Inicio() {
  const { territorio, especies, lugares, galeria, visita, app, contenidos } = useDatos();
  const portada = territorio.imagenes?.portada;
  useDocumentTitle();

  const cuenta = (c) => especies.filter((e) => e.categoria === c).length;
  const marcadas = especies.filter((e) => e.destacada);
  const destacadas = (marcadas.length ? marcadas : especies).slice(0, 6);

  return (
    <>
      <section className="mum-hero position-relative overflow-hidden">
        <span className="mum-blob" aria-hidden="true" />
        <span className="mum-blob mum-blob--2" aria-hidden="true" />
        <div className="container pt-5 pb-5 mb-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              {territorio.territorio && (
                <p className="mum-etiqueta rounded-pill d-inline-flex align-items-center gap-2 px-3 py-1 mb-3">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                  {territorio.territorio}
                </p>
              )}
              <h1 className="display-3 fw-medium mb-3">{territorio.nombre}</h1>
              {territorio.intro && <p className="lead text-muted mb-4">{territorio.intro}</p>}
              <div className="d-flex flex-wrap gap-2">
                <Link className="btn btn-primary btn-lg rounded-pill" to="/biodiversidad">Ver biodiversidad</Link>
                <Link className="btn btn-outline-primary btn-lg rounded-pill" to="/lugares">Ver lugares</Link>
              </div>
              <dl className="d-flex flex-wrap gap-4 mt-4 mb-0">
                {lugares.length > 0 && (
                  <div className="mum-dato"><dt className="fw-medium">{lugares.length} lugares</dt><dd className="small text-muted m-0">para recorrer</dd></div>
                )}
                <div className="mum-dato"><dt className="fw-medium">3 categorías</dt><dd className="small text-muted m-0">aves, otra fauna y flora</dd></div>
                <div className="mum-dato"><dt className="fw-medium">Acceso libre</dt><dd className="small text-muted m-0">sin cuentas ni registro</dd></div>
              </dl>
            </div>
            {(galeria.video?.src || portada?.url) && (
              <div className="col-lg-5">
                <div className="mum-video-marco mx-auto ms-lg-auto">
                  {galeria.video?.src ? (
                    <VideoPlayer video={galeria.video} poster={portada} />
                  ) : (
                    <ImagenFicha foto={portada} categoria="flora" alt={territorio.nombre} proporcion="4x5" prioridad sizes="(min-width: 992px) 360px, 90vw" className="mum-foto-portada" />
                  )}
                </div>
                <p className="small text-muted text-center mt-2 mb-0">
                  {galeria.video?.src ? galeria.video.titulo : portada?.credito && `Foto: ${portada.credito}`}
                </p>
              </div>
            )}
          </div>
        </div>
        <svg className="mum-onda" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C240 80 480 0 720 30S1200 80 1440 36V80H0Z" /></svg>
      </section>

      <div className="container pb-5 d-flex flex-column gap-5">
        <Revelar as="section" aria-labelledby="explora-titulo">
          <h2 id="explora-titulo" className="h2">Explora el humedal</h2>
          <p className="text-muted">Cuatro formas de empezar.</p>
          <div className="row g-3">
            <div className="col-sm-6 col-lg-3"><TarjetaAcceso to="/aves" titulo="Aves" texto={`${cuenta('aves')} fichas`} color="turquesa" categoria="aves" /></div>
            <div className="col-sm-6 col-lg-3"><TarjetaAcceso to="/fauna" titulo="Otra fauna" texto={`${cuenta('fauna')} fichas`} color="marino" categoria="fauna" /></div>
            <div className="col-sm-6 col-lg-3"><TarjetaAcceso to="/flora" titulo="Flora" texto={`${cuenta('flora')} fichas`} color="oliva" categoria="flora" /></div>
            <div className="col-sm-6 col-lg-3"><TarjetaAcceso to="/lugares" titulo="Lugares" texto={`${lugares.length} sectores`} color="celeste" categoria="flora" /></div>
          </div>
        </Revelar>

        {territorio.sobre && <Revelar><SeccionSobre sobre={territorio.sobre} foto={territorio.imagenes?.sobre} /></Revelar>}

        {destacadas.length > 0 && (
          <Revelar as="section" aria-labelledby="destacadas-titulo">
            <h2 id="destacadas-titulo" className="h2">Especies destacadas</h2>
            <p className="text-muted">Una muestra del catálogo.</p>
<<<<<<< HEAD
            <CarruselHorizontal etiqueta="Especies destacadas">
              {destacadas.map((e) => (
                <Link key={e.id} to={rutaEspecie(e)} className="text-decoration-none">
                  <ImagenFicha foto={e.foto} categoria={e.categoria} alt={e.nombreComun} proporcion="1x1" />
                  <strong className="d-block mt-2 fw-medium">{e.nombreComun}</strong>
                  <small className="text-muted">{CATEGORIAS[e.categoria]?.nombre}</small>
                </Link>
              ))}
            </CarruselHorizontal>
          </Revelar>
=======
            <GaleriaExpansion
              etiqueta="Galería de especies destacadas"
              items={destacadas.map((especie) => ({
                id: especie.id,
                foto: especie.foto,
                categoria: especie.categoria,
                alt: especie.nombreComun,
                to: rutaEspecie(especie),
              }))}
            />
          </section>
>>>>>>> f6d09d9218d2bc77889274fa3ace076d4036a0ba
        )}

        {contenidos?.inicio?.length > 0 && <Revelar><BloqueEditorial bloques={contenidos.inicio} /></Revelar>}
        <Revelar><BloqueRecorrido lugares={lugares} /></Revelar>
        <Revelar><MosaicoGaleria fotos={galeria.fotos} /></Revelar>
        <Revelar><BloqueVisita visita={visita} /></Revelar>
        <Revelar><BandaApp app={app} /></Revelar>
        <Revelar><FranjaTransparencia /></Revelar>
      </div>
    </>
  );
}
