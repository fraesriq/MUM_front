/** Números de página a mostrar: siempre la primera, la última y las vecinas de la actual; el resto se resume con "…". */
function paginasVisibles(actual, total) {
  const set = new Set([1, total, actual - 1, actual, actual + 1].filter((n) => n >= 1 && n <= total));
  const orden = [...set].sort((a, b) => a - b);
  const salida = [];
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) salida.push(`hueco-${n}`);
    salida.push(n);
  });
  return salida;
}

/** Paginación con el estilo de chips del sitio. No se muestra si hay una sola página. */
export default function Paginacion({ actual, total, onCambiar }) {
  if (total <= 1) return null;
  return (
    <nav className="mum-paginacion d-flex flex-wrap justify-content-center align-items-center gap-2 mt-4" aria-label="Paginación">
      <button type="button" className="mum-chip btn btn-sm rounded-pill px-3" disabled={actual === 1} onClick={() => onCambiar(actual - 1)}>
        <span aria-hidden="true">‹ </span>Anterior
      </button>
      {paginasVisibles(actual, total).map((n) =>
        typeof n === 'string' ? (
          <span key={n} className="text-muted px-1" aria-hidden="true">…</span>
        ) : (
          <button
            key={n}
            type="button"
            className={`mum-chip mum-paginacion__num btn btn-sm rounded-pill${n === actual ? ' active' : ''}`}
            aria-label={`Página ${n}`}
            aria-current={n === actual ? 'page' : undefined}
            onClick={() => n !== actual && onCambiar(n)}
          >
            {n}
          </button>
        ),
      )}
      <button type="button" className="mum-chip btn btn-sm rounded-pill px-3" disabled={actual === total} onClick={() => onCambiar(actual + 1)}>
        Siguiente<span aria-hidden="true"> ›</span>
      </button>
    </nav>
  );
}
