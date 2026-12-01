> **REEMPLAZADO.** Este fue un contrato propuesto antes de recibir la documentación real del Backend (`Documentacion_API_MUM.docx`, API del Catálogo v1). Ver `INTEGRACION_API_REAL.md`.

# Contrato de la API (Frontend <-> Express)

El Frontend ya está listo para consumir estos endpoints. Se activa con VITE_API_URL en el .env.
Todos son GET, devuelven JSON, reciben ?humedal=<id> y usan los mismos nombres que src/data/mayaca/*.json.

| Endpoint        | Respuesta                                                                                  |
|-----------------|--------------------------------------------------------------------------------------------|
| /api/config     | { territorio, navegacion, visita, app }                                                    |
| /api/especies   | [ especie, ... ]                                                                           |
| /api/lugares    | [ lugar, ... ]                                                                             |
| /api/galeria    | { fotos: [ foto, ... ], video: { src, titulo, estado } | null }                           |

## Formas de los datos (las claves van en camelCase y los id son estables, RN08)

especie: { id, categoria: "aves"|"fauna"|"flora", nombreComun, nombreCientifico|null, descripcion|null,
           atributos: [{k, v}], fuente|null, foto: {url, alt, credito}|null,
           estado: "aprobado"|"pendiente", destacada: bool, lugares: [idLugar] }
lugar:   { id, orden, nombre, posicionPlano: {x, y}|null, descripcion|null, estado, ubicacion: {url}|null,
           plano: url|null, fotos: [ {url, alt, credito} ] }
foto:    { id, categoria: "paisaje"|"fauna"|"flora", url|null, alt, credito|null, estado }
territorio: { nombre, nombreCorto, territorio, intro, logo: {src, alt}|null, logoOscuro: {src, alt}|null }
app:     { android: url|null, ios: url|null, descripcion, beneficios: [{titulo, texto}] }   (RN06: null = "próximamente")
visita:  { estado, recomendaciones: [texto], normas: {si: [texto], no: [texto]}, historia|null,
           canales: [{nombre, url}] }
navegacion: { enlaces: [...], cta }   (ver src/data/mayaca/navegacion.json)

## Reglas
- Un campo sin dato se envía como null (o lista vacía). El Frontend lo oculta o muestra "Pendiente"; nunca se inventa (RN02, RN03, RN06).
- Los registros sin id, sin nombre o con categoría inválida se descartan en el Frontend; no tumban el sitio.
- CORS: permitir el origen del Frontend. HTTPS obligatorio (RNF07).
- Errores: cualquier código distinto de 2xx muestra el aviso "No pudimos cargar esta información" con botón Reintentar.
