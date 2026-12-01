/** Textos editoriales aprobados en la API para la portada (sección "inicio"). Se ocultan si no hay ninguno. */
export default function BloqueEditorial({ bloques }) {
  if (!bloques?.length) return null;
  return (
    <section aria-label="Novedades del museo" className="d-flex flex-column gap-4">
      {bloques.map((b) => (
        <article key={b.id ?? b.titulo}>
          <h2 className="h3">{b.titulo}</h2>
          {b.texto && <p className="text-muted mb-0" style={{ whiteSpace: 'pre-line' }}>{b.texto}</p>}
        </article>
      ))}
    </section>
  );
}
