# Despliegue (para DevOps)

El sitio es una SPA con rutas como /lugares/poza-del-8. El servidor debe devolver index.html para
cualquier ruta que no sea un archivo, o los enlaces compartidos darán 404 (RF02).

| Hosting                         | Archivo que ya viene listo                         |
|---------------------------------|----------------------------------------------------|
| Azure Static Web Apps           | public/staticwebapp.config.json (se copia a dist/) |
| Azure App Service (Windows/IIS) | public/web.config (se copia a dist/)               |
| Nginx / Linux                   | deploy/nginx.conf                                  |

Pasos: npm ci  ->  npm run build  ->  publicar el contenido de dist/.
Variables de entorno (en el pipeline, no en el repositorio): VITE_USAR_API=true (si el sitio consume la API vía proxy) y, si aplica, VITE_HUMEDAL.
HTTPS es obligatorio (RNF07): configurarlo en el hosting.
