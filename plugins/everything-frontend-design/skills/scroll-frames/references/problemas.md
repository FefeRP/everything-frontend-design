# Problemas frecuentes: scroll-frames

| Síntoma | Causa probable | Arreglo |
|---|---|---|
| El scroll "salta" a tirones aunque cargó todo | Vídeo con velocidad no constante, o pocos frames para un tramo largo | Revisa la hoja de contactos; recorta arranque/frenada (`--inicio/--fin`); más frames o tramo más corto; interpolar (`minterpolate`) solo como último recurso: mezcla fotogramas y deja frames blandos |
| Va suave en escritorio y a tirones en móvil | Frames de escritorio en móvil, DPR sin tope, o dos suavizados apilados (Lenis + `scrub: 1`) | Variante `movil`, `dprMax: 2`, `scrub: true` con Lenis |
| La pestaña de Safari iOS se recarga sola | Memoria: demasiados frames decodificados o canvas enormes | Ventana LRU más pequeña (`maxBitmaps: 16`), frames de 720 px, un solo canvas |
| Canvas en blanco un instante al entrar | Se muestra el canvas antes de su primer frame | El canvas empieza con `opacity: 0` y se añade `.lista` tras `await crearFrameScrubber` |
| Borde/franja alrededor del producto | `cover` en una pantalla de otra proporción y fondo de sección distinto al del vídeo | Mismo color de fondo exacto; pide al generador margen alrededor del producto |
| Producto cortado en móvil | Recorte 9:16 centrado y el sujeto no está en el centro | `--recorte-movil x=0.4` (o lo que toque) o una toma vertical propia |
| El texto encima no se lee en algún momento | Contraste medido en un solo frame | Mide sobre el frame más claro de su tramo; pon degradado o placa detrás |
| El pin "pega un salto" al empezar | La sección cambia de altura al cargar (fuentes/imágenes) | `width/height` en el póster, `ScrollTrigger.refresh()` tras cargar fuentes |
| Modo vídeo: no se mueve en iPhone | Ahorro de batería / autoplay bloqueado | `vs.ok === false` → enseña el póster; reintenta con el primer toque (ya lo hace el motor) |
| Modo vídeo: seeks lentos | GOP largo (vídeo "para reproducir") | Recodifica con `--video-scrub` (`-g 8`, móvil `-g 4`) |
| Modo vídeo: al llegar al final se ve el primer fotograma, o salta | Se buscó el último fotograma: dispara `ended` y hay navegadores que vuelven al principio | Motor 1.4.0+: `margenFinal` (3 por defecto) no pide los últimos; el último tramo de `tramos` no pasa de `vs.toma` |
| Modo vídeo: el texto se lee mal porque la imagen corre debajo | Tiempo atado al scroll en línea recta | `tramos`: lento donde hay texto, rápido entre medias (`receta-video-con-tramos.md`) |
| Modo vídeo: tirones solo en los tramos lentos | Pocos fotogramas para mucho scroll | `--lentos "a-b:3"` al extraer y `densidad` en el motor; o tramo lento más corto |
| Modo vídeo: `--lentos` y el MP4 sale con menos fotogramas de los que avisa el script | `minterpolate` no saca los últimos de cada trozo (necesita mirar hacia delante) | Versión actual de `extraer-frames` (los rellena); si lo montas a mano, 4 fotogramas reales de más, `tpad=stop_mode=clone` y `trim=end_frame` |
| El texto se va de su sitio en otras pantallas | Posición en % de la ventana; con `object-fit: cover` el vídeo se recorta distinto | Coordenadas del vídeo con `cqw/cqh` (`receta-video-con-tramos.md` §4) o `puntoCover()` |
| El texto no tiene contraste en algún fotograma de su tramo | Tono elegido a ojo en un fotograma | `tono-zonas.mjs` mide el peor de 8 fotogramas del tramo y dice tinta o blanco |
| El sonido sigue al salir de la sección | La sección siguiente es más baja que la pantalla y la escena nunca sale de vista | Sección siguiente de al menos una pantalla, u observa otro elemento en `seccion` |
| 404 de frames en producción | Ruta base distinta (subcarpeta, CDN) | `base` absoluto y con `/` final; revisa `manifest.json` en Red |
