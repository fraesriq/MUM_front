const ESTILOS = {
  pendiente: ['text-bg-warning', 'Pendiente'],
  autorizado: ['text-bg-success', 'Autorizado'],
  rechazado: ['text-bg-danger', 'Rechazado'],
};

/** Estado de permiso de un archivo (RN05: solo lo "autorizado" se publica). */
export default function InsigniaPermiso({ permiso }) {
  const [clase, texto] = ESTILOS[permiso] ?? ['text-bg-light', permiso];
  return <span className={`badge rounded-pill ${clase}`}>{texto}</span>;
}
