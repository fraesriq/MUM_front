import { useEffect, useRef, useState } from 'react';

/**
 * Video autorizado (RF06): silenciado, en bucle, con botón de pausa.
 * Si el archivo no existe o falla, muestra un aviso claro en vez de un reproductor roto.
 *
 * @param {{src: string, titulo?: string}} [props.video]
 * @param {{url?: string, credito?: string}} [props.poster]  Foto que se ve mientras carga o si el video falla.
 */
export default function VideoPlayer({ video, poster, ancho = false, className = '' }) {
  const ref = useRef(null);
  const [lista, setLista] = useState(false);
  const [falla, setFalla] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    setLista(false);
    setFalla(false);
    setPausado(false);
  }, [video?.src]);

  if (!video?.src) return null;

  const alternar = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPausado(false);
    } else {
      v.pause();
      setPausado(true);
    }
  };

  return (
    <div className={`mum-video${ancho ? ' mum-video--ancho' : ''} position-relative rounded-5 overflow-hidden ${className}`}>
      {!falla && (
        <video
          ref={ref}
          muted
          loop
          autoPlay
          playsInline
          preload="metadata"
          poster={poster?.url}
          aria-label={video.titulo || 'Video del humedal'}
          onCanPlay={() => setLista(true)}
          onError={() => setFalla(true)}
        >
          <source src={video.src} type="video/mp4" onError={() => setFalla(true)} />
        </video>
      )}
      {(!lista || falla) && (
        <div className={`mum-video__aviso position-absolute top-0 start-0 w-100 h-100 d-flex justify-content-center text-white text-center p-3 ${poster?.url ? 'align-items-end' : 'align-items-center'}`}>
          {poster?.url && <img src={poster.url} srcSet={poster.srcSet} sizes="(min-width: 992px) 360px, 90vw" alt="" aria-hidden="true" className="position-absolute top-0 start-0 w-100 h-100" style={{ objectFit: 'cover', objectPosition: poster.posicion }} />}
          <span className="position-relative d-flex flex-column gap-1 align-items-center">
            <span className="mum-video__texto rounded-pill px-3 py-1">{falla ? 'El video no está disponible por ahora.' : 'Cargando video…'}</span>
            {poster?.url && <small className="mum-video__texto rounded-pill px-2">Foto: {poster.credito || 'crédito pendiente'}</small>}
          </span>
        </div>
      )}
      {lista && !falla && (
        <button type="button" className="mum-video__btn btn btn-sm btn-primary rounded-pill" onClick={alternar}>
          {pausado ? 'Reproducir video' : 'Pausar video'}
        </button>
      )}
    </div>
  );
}
