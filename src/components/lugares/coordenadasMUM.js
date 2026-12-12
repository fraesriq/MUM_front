/**
 * Coordenadas de la tabla `coordenada` de la base de datos (id 1 a 8).
 * PROVISORIO: se asignan al lugar por su orden (1 a 8) mientras la API no entregue latitud/longitud
 * por lugar. Cuando la API las traiga, ubicacion de cada lugar manda y esta lista deja de usarse.
 * Debe confirmarse con backend qué coordenada corresponde a cada lugar.
 */
export const COORDENADAS_POR_ORDEN = {
  1: { lat: -32.8821551, lng: -71.2664446 },
  2: { lat: -32.8831603, lng: -71.2699339 },
  3: { lat: -32.8819867, lng: -71.2689735 },
  4: { lat: -32.8727076, lng: -71.2559442 },
  5: { lat: -32.8694324, lng: -71.2495234 },
  6: { lat: -32.8519688, lng: -71.23962 },
  7: { lat: -32.8842063, lng: -71.2706777 },
  8: { lat: -32.8760303, lng: -71.2676136 },
};

/** Devuelve { lat, lng } del lugar: la de los datos si existe; si no, la provisoria por orden; si no, null. */
export function coordenadaDe(lugar, indice = 0) {
  if (lugar?.ubicacion && Number.isFinite(lugar.ubicacion.lat) && Number.isFinite(lugar.ubicacion.lng)) {
    return { lat: lugar.ubicacion.lat, lng: lugar.ubicacion.lng };
  }
  return COORDENADAS_POR_ORDEN[lugar?.orden ?? indice + 1] ?? null;
}
