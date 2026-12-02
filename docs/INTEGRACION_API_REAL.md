# Integración con la API real del Catálogo MUM (v1)

Base: `Documentacion_API_MUM.docx` (Francisco Espíndola) y `docs/openapi.yaml` del repositorio del Backend.

## Lo que dice la API y cómo lo resolvemos
| Hecho de la API | Consecuencia en el Frontend |
|---|---|
| Autentica **aplicaciones** (OAuth `client_credentials`, id + secreto). El JWT va en `X-Application-Token`, no en `Authorization`. Dura 900 s y no hay refresh. | El navegador **no puede** guardar el secreto. Se usa un proxy de lectura (`server/mum-proxy.js`) que emite y reutiliza el token. |
| La documentación pide un backend intermediario para webs. | `npm run proxy` en desarrollo; en producción se publica detrás de `/api` (Nginx o Azure). |
| Lectura = `catalog:read`. Escritura = `catalog:write`. | El proxy solo reenvía GET de una lista cerrada. El cliente del sitio debe ser de **solo lectura**. |
| Fichas públicas por **slug**; solo aprobadas. | Las URL del sitio pasan a usar slug. Las insignias "Pendiente" no aparecerán con datos reales. |
| Lugar sin coordenadas confirmadas: `latitud`, `longitud`, `url_mapa` = `null`. | Coincide con RN03: sin enlace ni punto. |
| Fotos: URL firmada temporal (`url` + `url_expires_in`). | No guardar URLs; recargar al vencer o si falla la imagen. |
| `contenidos/aprobados`, `galeria` devuelven `{ items, total, page, limit }` (limit máx. 100). | El adaptador pagina. |
| 401 puede ser token vencido o fallo de permisos. | Una sola renovación; nunca en bucle (el proxy ya lo hace). |

## Lo que falta para conectar (y lo que necesito de Francisco)
1. **`docs/openapi.yaml`** (nombres exactos de campos de especies, lugares, archivos, contenidos y fuentes). El .docx no los trae.
2. **Credenciales de lectura** y origen HTTPS del ambiente dev (`MUM_API_URL`, `MUM_ID_CLIENTE`, `MUM_API_SECRET`), con alcance solo `catalog:read`.
3. **Slugs de categorías** (¿`aves`, `otra-fauna`, `flora`?).
4. **Dónde vive la configuración del sitio.** La API no tiene "config del territorio". Propuesta: usar `contenidos/aprobados?seccion=` con secciones acordadas: `inicio` (nombre, intro), `sobre`, `app` (descripción), `visita` (recomendaciones), `normas`, `historia`, `canales`. Faltan además: logos (¿archivos de tipo logo?) y **enlaces de tiendas de la app** (RN06).
5. ¿Existe relación **lugar–especie** ("qué se ve en este lugar")? Hoy el sitio la muestra con datos de ejemplo.
6. **Plano ilustrativo:** la API da latitud/longitud, no posiciones x,y para nuestro plano esquemático. Opciones: (a) quitar los puntos del plano y listar los lugares con "Abrir en el mapa" solo si `url_mapa` existe; (b) que el Backend agregue un campo de posición. Recomiendo (a) por RN03.
7. ¿Dónde se despliega el proxy en producción (Azure)? Decisión de Boris.
8. ¿El ambiente dev ya tiene las semillas con datos reales?

## Cómo probar el proxy hoy

En Cloudflare Pages, `functions/api/v1/[[ruta]].js` atiende `/api/v1/*` en el mismo dominio. No se ejecuta `npm run proxy` en Pages. Despliega desde el repositorio con `npm run build` y salida `dist`; subir solo los archivos estáticos no instala la función.

En **Settings → Variables and Secrets**, selecciona el entorno que recibe `develop` (Preview, o Production si es la rama principal del proyecto de desarrollo). Configura `VITE_USAR_API=true`, `VITE_HUMEDAL=mayaca` y `VITE_API_BASE=/api/v1`. Para la función define `MUM_API_URL` (origen HTTPS, sin ruta), `MUM_ID_CLIENTE` y `MUM_API_SECRET` (cifrado, sin prefijo `VITE_`, alcance `catalog:read`). Usa credenciales de desarrollo solo en ramas de confianza. Vuelve a desplegar y comprueba que `/api/v1/categorias` devuelve el catálogo en JSON.

En local:
```
npm run proxy                           # http://localhost:8787
npm run dev                             # en otra terminal; Vite envía /api al proxy
npm run test:proxy                      # 11 pruebas con una API simulada
```
Requiere Node 20.6 o superior.


---
## Cómo se activa (versión actual)

1. Usa el `.env` de la raíz. Si no existe, créalo a partir de `.env.example`. Configura `MUM_API_URL` con el origen HTTPS del backend (sin `/api/v1` ni `/oauth/token`) y completa `MUM_ID_CLIENTE` y `MUM_API_SECRET` (credencial **catalog:read**). No uses el prefijo `VITE_` para credenciales ni publiques el archivo.
2. En ese mismo `.env`, configura `VITE_USAR_API=true`. Terminal 1: `npm run proxy`. Terminal 2: `npm run dev`. Reinicia ambos procesos tras cambiar su configuración.
3. `npm run diagnostico-api` imprime la forma (campos y tipos) de cada endpoint, sin secretos ni URLs firmadas. Contrástala con `docs/openapi.yaml`; si un campo se llama distinto, se corrige solo en `src/services/mapeoMUM.js`.

Recorrido: categorías → especies por slug de categoría → detalle por slug. Portada: `/contenidos/aprobados?seccion=inicio`. Lugares sin coordenadas no llevan marcador ni punto en el plano. Las URLs de fotos vencen: el sitio vuelve a consultar solo antes de que caduquen.
