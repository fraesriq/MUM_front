import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cargarHumedal, humedalActivo, modoDatos } from '../services/api';

const DatosContext = createContext(null);

export function DatosProvider({ children }) {
  const [estado, setEstado] = useState({ cargando: true, error: null, datos: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vivo = true;
    setEstado({ cargando: true, error: null, datos: null });
    cargarHumedal(humedalActivo())
      .then((datos) => vivo && setEstado({ cargando: false, error: null, datos }))
      .catch((error) => vivo && setEstado({ cargando: false, error, datos: null }));
    return () => {
      vivo = false;
    };
  }, [intento]);

  // Las URLs de las fotos de la API vencen: se vuelve a consultar en silencio antes de que eso ocurra.
  useEffect(() => {
    const datos = estado.datos;
    if (!datos || modoDatos !== 'api') return undefined;
    const vencimientos = [...datos.galeria.fotos, ...datos.especies.map((e) => e.foto), ...datos.lugares.flatMap((l) => l.fotos)]
      .map((f) => f?.urlVence)
      .filter(Number.isFinite);
    if (!vencimientos.length) return undefined;
    const espera = Math.max(30_000, Math.min(...vencimientos) - Date.now() - 60_000);
    const t = setTimeout(() => {
      cargarHumedal(humedalActivo()).then((nuevos) => setEstado({ cargando: false, error: null, datos: nuevos })).catch(() => {});
    }, espera);
    return () => clearTimeout(t);
  }, [estado.datos]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  const valor = useMemo(() => ({ ...estado, reintentar }), [estado, reintentar]);

  return <DatosContext.Provider value={valor}>{children}</DatosContext.Provider>;
}

/** Estado de carga completo (solo lo usa App.jsx). */
export const useEstadoDatos = () => useContext(DatosContext);

/** Datos del humedal ya cargados. Úsalo en cualquier página o componente. */
export function useDatos() {
  const ctx = useContext(DatosContext);
  if (!ctx?.datos) throw new Error('useDatos debe usarse dentro de <DatosProvider> con datos cargados.');
  return ctx.datos;
}
