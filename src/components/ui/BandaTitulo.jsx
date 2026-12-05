import { useEffect, useState } from 'react';

/** Foto de fondo decorativa de una banda. Si falla, la banda queda de color plano (RNF08). */
function FondoBanda({ foto, sinCredito }) {
  const [falla, setFalla] = useState(false);
  useEffect(() => setFalla(false), [foto?.url]);
  if (!foto?.url || falla) return null;
  return (
    <>
      <img
        src={foto.url}
        srcSet={foto.srcSet}
        sizes={foto.srcSet ? '(min-width: 1200px) 1140px, 100vw' : undefined}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="mum-banda__foto"
        style={foto.posicion ? { objectPosition: foto.posicion } : undefined}
        onError={() => setFalla(true)}
      />
      <span className="mum-banda__velo" aria-hidden="true" />
      {!sinCredito && <span className="mum-banda__credito">Foto: {foto.credito || 'crédito pendiente'}</span>}
    </>
  );
}

/** Cabecera de página con el H1 (un solo H1 por página, RNF02). Admite foto de fondo con velo de color; sinCredito oculta el pie de foto. */
export default function BandaTitulo({ titulo, texto, color = 'turquesa', foto, sinCredito = false, children }) {
  return (
    <header className={`mum-banda mum-banda--${color} position-relative overflow-hidden rounded-5 p-4 p-md-5 my-4 d-flex flex-wrap gap-3 align-items-center justify-content-between`}>
      <FondoBanda foto={foto} sinCredito={sinCredito} />
      <div className="position-relative">
        <h1 className="h2 m-0">{titulo}</h1>
        {texto && <p className="mb-0 mt-2">{texto}</p>}
      </div>
      {children && <div className="position-relative">{children}</div>}
    </header>
  );
}
