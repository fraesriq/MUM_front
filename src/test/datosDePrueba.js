/** Datos mínimos para probar componentes sin leer JSON ni API. */
const base = () => ({
  territorio: { nombre: 'Humedal de prueba', territorio: 'Territorio de prueba', logo: null, logoOscuro: null },
  navegacion: { enlaces: [] },
  especies: [],
  lugares: [],
  galeria: { fotos: [], video: null },
  visita: {},
  app: {},
});
let actuales = base();
export const fijarDatos = (parcial = {}) => {
  actuales = { ...base(), ...parcial };
};
export const datosActuales = () => actuales;
