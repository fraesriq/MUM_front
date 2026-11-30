# MUM_FRONT · Sitio web del Museo Urbano del Mayaca

React 18 + Vite + Bootstrap 5.3 + React Router 6. Sin login, sin formularios, sin carga de imágenes, sin datos personales.

## Arrancar
npm install
npm run dev          # http://localhost:5173
npm run build        # genera /dist

## Pruebas (RNF08)
npm test             # corre una vez
npm run test:watch   # modo continuo
Cubren casos borde: sin foto, sin nombre científico, sin enlaces, ruta inexistente, API caída.

## Datos: JSON hoy, API después (RF09)
Sin VITE_USAR_API el sitio lee src/data/<humedal>/*.json. Con VITE_USAR_API consume la API de Express.
Contrato para Backend: docs/CONTRATO_API.md. Despliegue (redirección de rutas, HTTPS): deploy/LEEME_DESPLIEGUE.md.

## Imágenes
Las fotos se montan desde JSON (portada, bandas, galería, fichas y lugares). Guía completa y reglas de autoría: docs/IMAGENES.md.
Para sumar fotos nuevas: copiarlas a fuentes-imagenes/ y ejecutar `npm i -D sharp` y `npm run imagenes`.

## Conexión con la API real (Backend)
La API del Catálogo usa credenciales de aplicación: el navegador no puede tenerlas.
Se usa un proxy de lectura (server/mum-proxy.js). Pasos y pendientes: docs/INTEGRACION_API_REAL.md.
El modo VITE_USAR_API anterior era un contrato propuesto y queda reemplazado por esta integración.

## Cambiar de humedal (RF10)
- En la URL:       http://localhost:5173/?humedal=demo
- Por defecto:     archivo .env  ->  VITE_HUMEDAL=demo
Los datos viven en src/data/<humedal>/*.json. Para otro humedal, copia la carpeta "mayaca" y edítala.
Cuando exista la API (Express + MySQL), solo se cambia src/services/api.js. Ninguna vista se toca.

## Estructura
src/
  context/DatosContext.jsx      carga los datos y los reparte (loading / error / reintentar)
  services/api.js               único lugar que sabe de dónde vienen los datos
  components/layout/            NavbarMUM, FooterMUM, Layout, ErrorBoundary
  components/ui/                ImagenFicha, Insignia, EstadoVacio, EstadoError, BandaTitulo, ...
  components/catalogo/          TarjetaEspecie, GrillaEspecies
  components/lugares/           MapaInteractivo, PanelLugar
  components/media/             VideoPlayer
  components/busqueda/          BuscadorGlobal (Ctrl/Cmd + K)
  pages/                        una por ruta
  styles/                       tokens.css (paleta) y main.css

## Rutas
/  /biodiversidad  /aves  /fauna  /flora  /biodiversidad/:categoria/:id
/lugares  /lugares/:id  /galeria  /aplicacion  /visita  /creditos  /privacidad  *

## Contenido pendiente de la contraparte
Fichas reales, fotos con autor, nombres científicos, coordenadas, enlaces de tiendas,
canales oficiales y textos legales. Mientras tanto la interfaz muestra la insignia "Pendiente".
Video: public/video/mum-humedal.mp4 (si no existe, se muestra un aviso).
