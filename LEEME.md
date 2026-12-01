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

## Administrador de imágenes (/admin)
Lista, sube, edita, autoriza y asocia fotos a especies y lugares usando la API de MUM_back.

- Rutas: /admin/imagenes, /admin/imagenes/nueva, /admin/imagenes/:id
- El navegador llama a /api/admin/*. Ese intermediario (functions/_lib/adminProxy.js) guarda el
  secreto, pide un token catalog:write y reenvía solo las rutas permitidas. El secreto nunca
  llega al navegador ni al build.
- La foto se sube directo a R2 con una URL firmada. Antes se puede optimizar (máx. 2400 px, WebP).

### En local
1. Copia .env.example a .env y completa MUM_API_URL, MUM_ID_CLIENTE y MUM_API_SECRET con un
   cliente que tenga alcance catalog:write. Lo crea el responsable del back:
   npm run client -- create "admin imagenes front" catalog:write
2. npm run dev y abre http://localhost:5173/admin. En local no hay login: el middleware de Vite
   solo responde desde el mismo equipo.

### En Cloudflare Pages
1. Settings > Variables (cifradas): MUM_API_URL, MUM_ID_CLIENTE, MUM_API_SECRET,
   CF_ACCESS_TEAM_DOMAIN (ej. mum.cloudflareaccess.com) y CF_ACCESS_AUD.
2. Zero Trust > Access > Applications > Self-hosted: protege <dominio>/admin y <dominio>/api/admin
   con una política que permita solo los correos de los administradores. Copia el
   "Application Audience (AUD) Tag" en CF_ACCESS_AUD.
3. Sin CF_ACCESS_* el administrador responde 503: nunca queda abierto por error.
4. El bucket R2 debe permitir PUT desde el dominio en su regla CORS (ver MUM_back/docs/configuracion_r2.md).
