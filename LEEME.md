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
- Ingreso con usuario y contraseña de la tabla `usuario` de la BD (roles administrador y editor).
  Tras 5 intentos fallidos la cuenta se bloquea 15 minutos. Cada cambio queda en log_cambios
  con el correo de quien lo hizo.
- El navegador llama a /api/admin/*. Ese intermediario (functions/_lib/adminProxy.js) guarda el
  secreto de la aplicación (catalog:write), deja la sesión en una cookie HttpOnly y reenvía solo
  las rutas permitidas. Ni el secreto ni el token de sesión llegan al JavaScript del navegador.
- La foto se sube directo a R2 con una URL firmada. Antes se puede optimizar (máx. 2400 px, WebP).

### Usuarios (en MUM_back)
    npm run usuario -- crear correo@dominio.cl "Nombre Apellido" administrador
    npm run usuario -- listar
    npm run usuario -- clave correo@dominio.cl        (contraseña nueva)
    npm run usuario -- desactivar correo@dominio.cl
    npm run usuario -- activar correo@dominio.cl      (también quita el bloqueo)
La contraseña generada se muestra una sola vez.

### En local
1. En .env completa MUM_API_URL (http://localhost:3000 si el back corre local) y
   MUM_ADMIN_ID_CLIENTE / MUM_ADMIN_SECRET con un cliente catalog:write. Lo crea el responsable del back:
   npm run client -- create "admin imagenes front" catalog:write
2. npm run dev y abre /admin. El middleware de Vite atiende /api/admin y solo responde desde este equipo.

### En Cloudflare Pages
1. Settings > Variables (cifradas): MUM_API_URL, MUM_ADMIN_ID_CLIENTE, MUM_ADMIN_SECRET.
2. Sin esas variables el administrador responde 503.
3. El bucket R2 debe permitir PUT desde el dominio en su regla CORS (ver MUM_back/docs/configuracion_r2.md).
