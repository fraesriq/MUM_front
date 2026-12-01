import ImagenFicha from '../ui/ImagenFicha';
import Insignia from '../ui/Insignia';

const ICONOS = {
  agua: <path d="M12 3C8 8.5 5.5 11.5 5.5 15a6.5 6.5 0 0 0 13 0C18.5 11.5 16 8.5 12 3Z" />,
  ave: <><path d="M3 15c4 0 6-2 8-5l5-4 3 1-2 3c-1 5-5 9-11 9" /><circle cx="17" cy="7" r=".6" /></>,
  personas: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" /><circle cx="17" cy="9" r="2.3" /><path d="M16 14.2c2.8.2 5 2.2 5 5.3" /></>,
};

/** "Sobre el MUM" (RF01). Todo viene de territorio.sobre; sin datos, la sección no aparece. */
export default function SeccionSobre({ sobre, foto }) {
  if (!sobre?.titulo && !sobre?.texto) return null;
  const pilares = (sobre.pilares ?? []).filter((p) => p?.titulo);
  return (
    <section className="row g-4 align-items-center" aria-labelledby="sobre-titulo">
      <div className="col-lg-5">
        <h2 id="sobre-titulo" className="h2">{sobre.titulo}</h2>
        {sobre.texto && <p className="lead text-muted">{sobre.texto}</p>}
        <Insignia estado={sobre.estado} texto="Texto por validar" />
        {foto?.url && <ImagenFicha foto={foto} categoria="flora" alt={sobre.titulo} proporcion="3x2" mostrarCredito sizes="(min-width: 992px) 40vw, 100vw" className="mt-4" />}
      </div>
      {pilares.length > 0 && (
        <div className="col-lg-7">
          <div className="row g-3">
            {pilares.map((p) => (
              <div className="col-sm-4" key={p.titulo}>
                <div className="mum-pilar rounded-5 p-3 h-100">
                  <span className="mum-pilar__icono" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      {ICONOS[p.icono] ?? ICONOS.agua}
                    </svg>
                  </span>
                  <h3 className="h6 mt-3">{p.titulo}</h3>
                  {p.texto && <p className="small text-muted mb-0">{p.texto}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
