import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

/** Ejecuta una consulta del administrador y entrega { datos, cargando, error, recargar }. */
export default function useCargaAdmin(consulta, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    consulta()
      .then((datos) => vivo && setEstado({ datos, cargando: false, error: null }))
      .catch((error) => vivo && setEstado({ datos: null, cargando: false, error }));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);
  return { ...estado, recargar };
}

/** Categorías de la BD (Aves, Otra fauna, Flora) para selects y etiquetas. */
export function useCategoriasAdmin() {
  const { datos } = useCargaAdmin(() => adminApi.categorias(), []);
  return Array.isArray(datos) ? datos : [];
}
