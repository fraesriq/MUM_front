/** Botón de tienda de apps. Sin enlace oficial: "próximamente disponible" (RN06). */
export default function BotonTienda({ nombre, url, tam = 'lg', claro = false }) {
  if (url) {
    return (
      <a className={`btn btn-${claro ? 'turquesa' : 'primary'} btn-${tam} rounded-pill`} href={url} target="_blank" rel="noopener noreferrer">
        Descargar para {nombre}
      </a>
    );
  }
  return (
    <button type="button" className={`btn btn-${claro ? 'light' : 'outline-secondary'} btn-${tam} rounded-pill`} disabled aria-disabled="true">
      {nombre}: próximamente disponible
    </button>
  );
}
