/**
 * Campos de metadatos de un archivo. Controlado: recibe `valores` y avisa con `onCambio`.
 * Reglas del back: título y crédito obligatorios; texto alternativo obligatorio salvo video (RNF02).
 */
export default function FormArchivo({ valores, onCambio, categorias = [], deshabilitado = false }) {
  const cambiar = (campo) => (e) => {
    const { type, checked, value } = e.target;
    onCambio({ ...valores, [campo]: type === 'checkbox' ? checked : value });
  };
  const altObligatorio = valores.tipo !== 'video';

  return (
    <fieldset disabled={deshabilitado} className="row g-3">
      <div className="col-12">
        <label className="form-label" htmlFor="fa-titulo">Título *</label>
        <input id="fa-titulo" className="form-control" required maxLength={200} value={valores.titulo} onChange={cambiar('titulo')} />
      </div>
      <div className="col-12">
        <label className="form-label" htmlFor="fa-alt">Texto alternativo {altObligatorio && '*'}</label>
        <textarea
          id="fa-alt"
          className="form-control"
          rows={2}
          maxLength={500}
          required={altObligatorio}
          value={valores.texto_alt}
          onChange={cambiar('texto_alt')}
          aria-describedby="fa-alt-ayuda"
        />
        <div id="fa-alt-ayuda" className="form-text">Describe lo que se ve en la imagen, para personas que usan lector de pantalla.</div>
      </div>
      <div className="col-md-6">
        <label className="form-label" htmlFor="fa-credito">Crédito (autor o fuente) *</label>
        <input id="fa-credito" className="form-control" required maxLength={200} value={valores.credito} onChange={cambiar('credito')} />
      </div>
      <div className="col-md-6">
        <label className="form-label" htmlFor="fa-categoria">Categoría</label>
        <select id="fa-categoria" className="form-select" value={valores.id_categoria} onChange={cambiar('id_categoria')}>
          <option value="">Sin categoría (lugar, paisaje…)</option>
          {categorias.map((c) => (
            <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
          ))}
        </select>
      </div>
      <div className="col-md-4">
        <label className="form-label" htmlFor="fa-permiso">Permiso de uso</label>
        <select id="fa-permiso" className="form-select" value={valores.permiso} onChange={cambiar('permiso')}>
          <option value="pendiente">Pendiente</option>
          <option value="autorizado">Autorizado</option>
          <option value="rechazado">Rechazado</option>
        </select>
      </div>
      <div className="col-md-4">
        <label className="form-label" htmlFor="fa-orden">Orden en galería</label>
        <input id="fa-orden" type="number" min={0} max={65535} className="form-control" value={valores.orden_galeria} onChange={cambiar('orden_galeria')} />
      </div>
      <div className="col-md-4 d-flex align-items-end">
        <div className="form-check form-switch mb-2">
          <input id="fa-galeria" className="form-check-input" type="checkbox" role="switch" checked={valores.en_galeria_general} onChange={cambiar('en_galeria_general')} />
          <label className="form-check-label" htmlFor="fa-galeria">Mostrar en la galería</label>
        </div>
      </div>
    </fieldset>
  );
}

/** Valores del formulario a partir de un archivo de la API. */
export const valoresDesdeArchivo = (a) => ({
  tipo: a.tipo,
  titulo: a.titulo ?? '',
  texto_alt: a.texto_alt ?? '',
  credito: a.credito ?? '',
  id_categoria: a.id_categoria ? String(a.id_categoria) : '',
  permiso: a.permiso ?? 'pendiente',
  en_galeria_general: Boolean(a.en_galeria_general),
  orden_galeria: a.orden_galeria ?? '',
});

/** Cuerpo para la API (tipos correctos: números o null, textos recortados). */
export const cuerpoDesdeValores = (v) => ({
  titulo: v.titulo.trim(),
  texto_alt: v.texto_alt.trim() || null,
  credito: v.credito.trim(),
  id_categoria: v.id_categoria === '' ? null : Number(v.id_categoria),
  permiso: v.permiso,
  en_galeria_general: Boolean(v.en_galeria_general),
  orden_galeria: v.orden_galeria === '' ? null : Number(v.orden_galeria),
});

/** Solo los campos que cambiaron (PUT parcial y bitácora limpia). */
export function cambiosEntre(original, actual) {
  const antes = cuerpoDesdeValores(original);
  const despues = cuerpoDesdeValores(actual);
  return Object.fromEntries(Object.entries(despues).filter(([campo, valor]) => antes[campo] !== valor));
}
