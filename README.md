# OKCAN – cómo subir un proyecto nuevo (para Nacho)

1. Entra al repo en github.com → `Add file` → `Upload files`.
2. Arrastra una **carpeta nueva** con las imágenes dentro de `projects`:
   - Nombre de carpeta: `10-nombre-del-proyecto` (el número manda el orden en el portfolio; el nombre es el título).
   - Archivos: `01-foto.jpg`, `02-foto.jpg`… (ese orden es el de la web). **El primero es la portada.**
   - Vale también vídeo (`.mp4`, mejor menos de 50 MB).
3. `Commit changes`. En 1-2 minutos aparece en la web. No hay que tocar código.

## Cambiar el orden de las fotos (rápido)
Cada proyecto tiene un archivo `order.txt` (en `projects/<proyecto>/order.txt`) con **un nombre de foto por línea**.
1. Ábrelo en GitHub → lápiz ✏️ (Edit).
2. Mueve las líneas al orden que quieras. **La primera línea es la portada.**
3. `Commit changes`. En 1-2 minutos se ve en la web.

- Las fotos que subas nuevas y no estén en la lista se añaden al final.
- Las líneas que empiezan por `#` y las vacías se ignoran.
- El orden de los proyectos en el portfolio se cambia igual en `projects/order.txt` (un nombre de carpeta por línea).

## Cómo se coloca el contenido
- Portada, imágenes anchas (panorámicas / 16:9) y vídeos: a ancho completo, pegados.
- Imágenes verticales, cuadradas o menos anchas: se colocan **al final**, en filas de igual altura, una al lado de otra y centradas.
- Subcarpetas dentro de un proyecto: de momento se muestran seguidas.

Límites: máx. 100 archivos por subida desde el navegador, 25 MB por archivo (web de GitHub); con git, 100 MB. El sitio publicado no puede pasar de 1 GB en total.

## Puesta en marcha (solo una vez)
- Settings → Pages → Source: **GitHub Actions**.
- Dominio okcancreative.com: Settings → Pages → Custom domain (más DNS).
