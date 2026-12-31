# Créditos

La licencia MIT de este repositorio cubre todo el código y los textos que contiene, que son propios. Este repositorio
no incluye ni modelos, ni fotos, ni vídeos, ni código de terceros.

## Ideas de terceros, reescritas
- **nateherkai/scroll-craft** (MIT). Ideas usadas en `scroll-frames` (`video-scrubber.js` y `extraer-frames.mjs`),
  reescritas y citadas en el código:
  - cargar el vídeo como blob;
  - acercarse al fotograma objetivo sin encadenar búsquedas;
  - codificar el MP4 con fotogramas clave frecuentes para buscar rápido.
- **Codrops, ImageTrailEffects** (MIT): la idea del rastro de imágenes que sigue al cursor (`rastro-cursor`), reescrita
  sin dependencias.

## Lo que usan las webs que salen
No viene incluido: cada proyecto lo instala con npm y se rige por su licencia.
- three.js (MIT)
- GSAP (licencia estándar de GSAP, gratuita)
- Lenis (MIT)
- Vite (MIT)
- MapLibre GL JS (BSD-3-Clause)
- HyperFrames (Apache-2.0), en `video-desde-html`
- glTF-Transform (MIT), en `escena-3d-gltf`

## Ideas estudiadas
- La cabecera de `gama-diagonal.js` (fila en diagonal, girar un producto sin mover los demás) sale del tutorial de
  @dave.parrado (TikTok, 30-12-2026), que la enseña sobre agrumeafarm.it. El código, la marca de la demo y sus etiquetas son
  propios: no se ha copiado nada de ninguno de los dos.

## Datos y servicios que nombran las skills
Las skills explican cómo usar fuentes externas con su atribución. Por ejemplo, `mapa-zoom-ubicacion` usa:
- OpenStreetMap (ODbL), servido por OpenFreeMap;
- la ortofoto PNOA del IGN (CC BY 4.0).

Esos datos no se guardan aquí: cada web los pide en directo y muestra su atribución.

`biblioteca-componentes` explica cómo usar un catálogo propio de componentes respetando la licencia de cada uno. El
catálogo no viaja con el plugin.
