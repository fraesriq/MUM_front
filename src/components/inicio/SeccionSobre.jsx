import { useEffect, useRef, useState } from 'react';
import ImagenFicha from '../ui/ImagenFicha';

const ICONOS = {
  agua: <path d="M12 3C8 8.5 5.5 11.5 5.5 15a6.5 6.5 0 0 0 13 0C18.5 11.5 16 8.5 12 3Z" />,
  ave: <><path d="M3 15c4 0 6-2 8-5l5-4 3 1-2 3c-1 5-5 9-11 9" /><circle cx="17" cy="7" r=".6" /></>,
  personas: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" /><circle cx="17" cy="9" r="2.3" /><path d="M16 14.2c2.8.2 5 2.2 5 5.3" /></>,
};

/** "Sobre el MUM" (RF01). Todo viene de territorio.sobre; sin datos, la sección no aparece. */
export default function SeccionSobre({ sobre, foto }) {
  const lista = useRef(null);
  const [visto, setVisto] = useState(false);

  // Las tarjetas entran una sola vez, cuando la lista se ve en pantalla (se respeta "reducir movimiento").
  useEffect(() => {
    const el = lista.current;
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || !('IntersectionObserver' in window) || sinMovimiento) {
      setVisto(true);
      return undefined;
    }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setVisto(true);
        obs.disconnect();
      }
    }, { threshold: 0.3 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!sobre?.titulo && !sobre?.texto) return null;
  const pilares = (sobre.pilares ?? []).filter((p) => p?.titulo);
  const hayFoto = Boolean(foto?.url);
  return (
    <section aria-labelledby="sobre-titulo">
      <h2 id="sobre-titulo" className="h2">{sobre.titulo}</h2>
      {sobre.texto && <p className="lead text-muted">{sobre.texto}</p>}
      <div className={`mum-sobre__grid mt-4${hayFoto && pilares.length ? '' : ' mum-sobre__grid--una'}`}>
        {hayFoto && <ImagenFicha foto={foto} categoria="flora" alt={sobre.titulo} proporcion="3x2" sizes="(min-width: 768px) 50vw, 100vw" className="mum-sobre__foto" />}
        {pilares.length > 0 && (
          <div ref={lista} className={`mum-sobre__lista${visto ? ' mum-sobre__lista--visto' : ''}`}>
            {pilares.map((p, i) => (
              <div className="mum-pilar mum-pilar--fila rounded-5" style={{ '--i': i }} key={p.titulo}>
                <span className="mum-pilar__icono" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    {ICONOS[p.icono] ?? ICONOS.agua}
                  </svg>
                </span>
                <div>
                  <h3 className="h6 mb-1">{p.titulo}</h3>
                  {p.texto && <p className="small text-muted mb-0">{p.texto}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
