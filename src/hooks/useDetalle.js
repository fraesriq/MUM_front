import { useEffect, useState } from 'react';
import { cargarDetalle, modoDatos } from '../services/api';

/** Une la ficha del listado con la del detalle: un campo vacío del detalle nunca borra uno que ya se tenía. */
function fusionar(base, detalle) {
  if (!detalle) return base;
  const salida = { ...base };
  for (const [k, v] of Object.entries(detalle)) {
    const vacio = v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
    if (!vacio) salida[k] = v;
  }
  return salida;
}

/**
 * Ficha completa de una especie o lugar.
 *  - Modo JSON: devuelve la ficha base al instante.
 *  - Modo API: muestra la base y pide el detalle por slug; un 404 se informa como "no disponible".
 */
export default function useDetalle(tipo, base, categoria) {
  const [estado, setEstado] = useState({ cargando: false, error: null, detalle: null });
  const id = base?.id;

  useEffect(() => {
    if (modoDatos !== 'api' || !id) return undefined;
    let vivo = true;
    setEstado({ cargando: true, error: null, detalle: null });
    cargarDetalle(tipo, id, { categoria })
      .then((detalle) => vivo && setEstado({ cargando: false, error: null, detalle }))
      .catch((error) => vivo && setEstado({ cargando: false, error, detalle: null }));
    return () => {
      vivo = false;
    };
  }, [tipo, id, categoria]);

  return {
    ficha: fusionar(base, estado.detalle),
    cargando: estado.cargando,
    error: estado.error,
    noDisponible: estado.error?.estado === 404,
  };
}
