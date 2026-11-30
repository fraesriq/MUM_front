# Cómo agregar y publicar imágenes

## Estado actual
Las 6 fotos que hoy se ven en el sitio salen del **Manual de identidad gráfica del MUM** (laguna, vista aérea, agua, bosque, tierra y piedras).
Son material institucional de la marca; **la autoría y la autorización de uso en el sitio están por confirmar** y por eso llevan `estado: "pendiente"` y el crédito
"Manual de identidad gráfica del MUM (autoría por confirmar)". La galería las marca como "Sin autorización" hasta que la contraparte las apruebe (RN05, RF12).
Aún **no hay fotos de especies ni de lugares concretos**: esas deben venir de la contraparte con autor y permiso.

## Dónde se usa cada foto (todo en JSON, nada en el código)
| Dónde se ve                          | Campo                                              |
|--------------------------------------|----------------------------------------------------|
| Portada (junto o en lugar del video) | `territorio.json` → `imagenes.portada`             |
| "Sobre el MUM" en la portada         | `territorio.json` → `imagenes.sobre`               |
| Banda de cada página                 | `territorio.json` → `imagenes.bandas.<aves,fauna,flora,biodiversidad,lugares,galeria,visita>` |
| Galería y su vista previa            | `galeria.json` → `fotos[]`                         |
| Ficha y tarjeta de una especie       | `especies.json` → `foto`                           |
| Ficha de un lugar                    | `lugares.json` → `fotos[]` (la primera también va en la banda) |

## Pasos para sumar fotos
1. Copia los originales a `fuentes-imagenes/` (esa carpeta no se sube a Git).
2. `npm i -D sharp` (una vez) y `npm run imagenes`: genera los WebP en `public/img/` y escribe en la consola el bloque JSON de cada foto.
3. Pega el bloque donde corresponda y completa **`alt`** (qué se ve), **`credito`** (autor o fuente) y **`estado`**.
4. Cuando la contraparte autorice el uso, cambia `estado` a `"aprobado"`. La insignia "Pendiente" desaparece sola.

## Reglas
- Toda foto lleva autor o fuente (RN05) y texto alternativo útil (RNF03). Sin permiso queda como `pendiente`, nunca como definitiva (RN01).
- Si una foto falta o no carga, la página no se rompe: se ve una ilustración de reserva (RNF08).
- Formato WebP, anchos 480, 960 y 1600 px, calidad ~72. Una foto de portada no debería pasar de ~300 KB (RNF04).
- No usar imágenes generadas por inteligencia artificial como si fueran fotos del humedal.
