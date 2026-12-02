import { useEffect, useRef, useState } from 'react';

/** Aparición suave al hacer scroll. Respeta "reducir movimiento" y no oculta nada si falla (RNF02). */
export default function Revelar({ children, className = '', as: Etiqueta = 'div', ...resto }) {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!('IntersectionObserver' in window) || sinMovimiento) {
      setVisto(true);
      return undefined;
    }
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setVisto(true);
        obs.disconnect();
      }
    }, { threshold: 0.1 });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <Etiqueta ref={ref} className={`mum-revelar${visto ? ' mum-revelar--visto' : ''} ${className}`} {...resto}>
      {children}
    </Etiqueta>
  );
}
