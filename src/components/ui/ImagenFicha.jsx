import { useEffect, useState } from 'react';
import IlustracionCategoria from './IlustracionCategoria';

const TAMANOS_GRILLA = '(min-width: 1200px) 25vw, (min-width: 576px) 50vw, 100vw';

/**
 * Foto con crédito (RN05). Si no hay foto, o falla al cargar, muestra una
 * ilustración de reserva con el mismo tamaño: la grilla nunca se rompe (RNF08).
 *
 * @param {{url?: string, srcSet?: string, ancho?: number, alto?: number, posicion?: string,
 *          alt?: string, credito?: string}} [props.foto]
 * @param {boolean} [props.prioridad]  Imagen principal de la página: se carga primero (RNF04).
 */
export default function ImagenFicha({
  foto,
  categoria,
  alt = '',
  proporcion = '4x3',
  mostrarCredito = false,
  prioridad = false,
  sizes = TAMANOS_GRILLA,
  className = '',
}) {
  const [falla, setFalla] = useState(false);
  useEffect(() => setFalla(false), [foto?.url]);

  const hayFoto = Boolean(foto?.url) && !falla;
  const [a, b] = proporcion.split('x').map(Number);

  return (
    <div className={className}>
      <div className="ratio rounded-4 overflow-hidden mum-imagen" style={{ '--bs-aspect-ratio': `${(b / a) * 100}%` }}>
        {hayFoto ? (
          <img
            src={foto.url}
            srcSet={foto.srcSet}
            sizes={foto.srcSet ? sizes : undefined}
            width={foto.ancho}
            height={foto.alto}
            alt={foto.alt || alt}
            loading={prioridad ? 'eager' : 'lazy'}
            fetchPriority={prioridad ? 'high' : undefined}
            decoding="async"
            style={foto.posicion ? { objectPosition: foto.posicion } : undefined}
            onError={() => setFalla(true)}
          />
        ) : (
          <div className="mum-imagen__reserva" role="img" aria-label={`Imagen pendiente: ${alt}`}>
            <IlustracionCategoria categoria={categoria} />
          </div>
        )}
      </div>
      {mostrarCredito && hayFoto && (
        <p className="small text-muted mt-1 mb-0">Foto: {foto.credito || 'crédito pendiente'}</p>
      )}
    </div>
  );
}
