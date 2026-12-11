# Receta: un plano de vídeo con textos encima, ligado al scroll

Para cuando la sección es **un plano largo** (llegar a un sitio, una cámara que recorre un producto, un paisaje que
pasa) con tres o cuatro textos encima. Atar el tiempo del vídeo al scroll en línea recta da dos fallos que se ven
mucho: el texto aparece mientras la imagen corre (no se lee) y el final salta o vuelve al principio. Esta receta los
resuelve con piezas de esta skill. Probada en Chrome con un vídeo de verdad conocida (51 comprobaciones).

Idea vista en un componente público de scroll con vídeo; el código de aquí es propio.

## 1. Guion del recorrido (antes de tocar código)

Escribe una tabla con el progreso del scroll, el segundo de la toma y qué pasa:

| Progreso | Segundo de la toma | Qué pasa |
|---|---|---|
| 0 → 0,09 | 0 → 0,25 | Título encima del cielo, la cámara casi quieta |
| 0,09 → 0,25 | 0,25 → 3,0 | Transición rápida |
| 0,25 → 0,42 | 3,0 → 3,55 | **Lento**: texto 2 en el cielo |
| 0,42 → 0,54 | 3,55 → 6,0 | Transición rápida |
| 0,54 → 0,76 | 6,0 → 6,55 | **Lento**: texto 3 en las colinas |
| 0,76 → 0,95 | 6,55 → 7,83 | Llega; texto 4 |
| 0,95 → 1 | quieto | Cierre y relevo al color de la sección siguiente |

Reglas:
- **Lento donde hay texto:** 0,3-0,6 s de toma por pantalla de scroll. **Rápido en las transiciones:** 3-6 s por
  pantalla. Menos de 4 veces de diferencia no se nota como intención.
- Cada texto, en un tramo lento y en una **zona vacía** del plano (cielo, pared, mesa), nunca encima del sujeto.
- El último segundo de la tabla no pasa de `vs.toma` (el motor para 3 fotogramas antes del final; si te pasas, avisa
  y recorta).

## 2. Codificar: fotogramas intercalados solo en los tramos lentos

En un tramo lento, un scroll de 600 px recorre medio segundo de toma: 12 fotogramas a 24 fps, y la imagen avanza a
saltos. Se intercalan fotogramas **solo ahí** (en lo rápido no se notan y pesarían):

```bash
node scripts/extraer-frames.mjs toma.mp4 public/frames/refugio --video-scrub --lentos "3.0-3.6:3,6.0-6.6:4"
```

- `desde-hasta:factor` en segundos de la toma; factor 2..6 (más de 6 se nota inventado). Los bordes se redondean al
  fotograma y el `manifest.videoScrub.densidad` dice dónde quedaron.
- Por defecto, interpolación por movimiento (`minterpolate` mci). `--intercalar mezcla` funde en vez de mover: solo
  para planos casi quietos (niebla, luz), porque en un objeto que se desplaza se ve doble.
- Revisa los tramos intercalados con una hoja de contactos: si hay bordes que tiemblan o se deforman, baja el factor o
  pide la toma más lenta al generador (siempre es mejor un fotograma real).
- Sale también `final-escritorio.webp` (y `-movil`): el fotograma donde se para el scroll, para el modo de menos
  movimiento.

## 3. Maqueta

```html
<section class="pista" aria-label="El camino al refugio">       <!-- alto = pantallas de recorrido + 1 -->
  <div class="escena">                                            <!-- sticky, 100svh, container-type: size -->
    <video muted playsinline preload="none" aria-hidden="true" poster="/frames/refugio/poster-escritorio.webp"></video>
    <img class="final" src="/frames/refugio/final-escritorio.webp" alt="…" width="1600" height="900">
    <div class="relevo" aria-hidden="true"></div>
    <p class="texto-video" data-tono="claro" data-entra="0.24" data-sale="0.42" style="--x:.56; --y:.14">
      <span class="mascara"><span class="linea">Se llega andando,</span></span>
      <span class="mascara"><span class="linea">cuarenta minutos.</span></span>
    </p>
    <!-- … -->
    <button class="sonido" type="button" aria-pressed="false">Sonido del viento</button>
  </div>
</section>
```

- Las líneas se cortan a mano (una `.linea` por línea): así el corte es el que se ha decidido.
- `poster` del vídeo = primer fotograma: mientras carga no hay hueco. `preload="none"` porque el motor lo descarga
  entero como blob.
- El `<img class="final">` solo se ve con menos movimiento (abajo).

## 4. Textos en coordenadas del vídeo

`--x`/`--y` son fracciones del **fotograma** (0..1), no de la ventana. Con `object-fit: cover` el vídeo se sale por
los lados (pantalla alta) o por arriba y abajo (pantalla ancha); el texto se mueve con él y, si su sitio queda fuera, se
queda pegado al borde. Sin JS, con unidades de contenedor:

```css
.escena { position: sticky; top: 0; height: 100svh; overflow: clip; container-type: size;
  --ar: calc(1600 / 900);                       /* proporción del vídeo */
  --borde: clamp(20px, 4cqw, 56px); }
.texto-video {
  position: absolute; margin: 0;
  --vw: max(100cqw, 100cqh * var(--ar));        /* lo que mide el vídeo con cover */
  --vh: max(100cqh, 100cqw / var(--ar));
  --ancho: min(23ch, 100cqw - 2 * var(--borde));
  width: var(--ancho);
  left: clamp(var(--borde), calc((100cqw - var(--vw)) / 2 + var(--x) * var(--vw)), calc(100cqw - var(--borde) - var(--ancho)));
  top: max(var(--borde), calc((100cqh - var(--vh)) / 2 + var(--y) * var(--vh)));
  visibility: hidden;                           /* textos-video.js lo enseña en su tramo */
}
```

Si en móvil un texto necesita otro sitio (el recorte vertical deja su zona fuera), dale `--xm`/`--ym` y usa en las
fórmulas `--px`/`--py` en vez de `--x`/`--y`: `.texto-video { --px: var(--x); --py: var(--y) }` y, en
`@media (max-width: 767px)`, `--px: var(--xm, var(--x)); --py: var(--ym, var(--y))`. No redefinas `--x` con su propio
valor (`--x: var(--xm, var(--x))` es un ciclo y la propiedad se anula).

`puntoCover()` (exportada por `video-scrubber.js`) hace la misma cuenta en JS, para pruebas o para algo pintado en un
canvas.

**El tono se mide, no se adivina.** Antes de publicar, una vez:

```bash
node scripts/tono-zonas.mjs toma.mp4 --zona "llegar:0.56,0.14,0.32,0.12@3.0-3.55" --zona "camas:0.55,0.72,0.32,0.12@6.0-6.55"
# llegar   fondo claro  → data-tono="claro" (#1b1916) · contraste en el peor fotograma 12:1 · AA
```

- Zona = `x,y,ancho,alto` en fracciones del fotograma (las mismas del texto) y `@desde-hasta` = los segundos de la toma
  en que el texto está a la vista. Mira 8 fotogramas y se queda con el peor.
- Tinta (`#1b1916`) sobre fondo claro, blanco cálido (`#f6f0e6`) sobre oscuro; cambia los dos con `--tinta`/`--blanco`
  si la marca tiene los suyos. Si da «NO», busca otra zona o pon un velo **solo detrás de ese texto**, no en toda la
  imagen.

## 5. Ritmo de los textos

```js
import { crearTextosVideo } from './textos-video.js';
const textos = crearTextosVideo({ textos: escena.querySelectorAll('.texto-video'), pantallas: 8 });
// en el mismo sitio que vs.progreso(p): textos.progreso(p)
```

- **Entran** subiendo desde su máscara, línea a línea, con 0,006 de progreso entre líneas.
- **Salen** solo con fundido (no vuelven a meterse en la máscara: parecería que el vídeo va marcha atrás) y 1,5 veces
  más rápido de lo que entraron. Lo que se va no merece la atención de lo que llega.
- **Se quedan el tiempo de leerlos:** `lecturaMinima(palabras) = 0,6 + palabras / 12` pantallas quietas y enteras. Si un
  tramo es corto, `textos.avisos` (y la consola) lo dicen: alarga el tramo o recorta el texto, no al revés.
- El último texto puede no salir (sin `data-sale`): acompaña al cierre.

## 6. Conectar

```js
import { crearVideoScrubber } from './video-scrubber.js';
import { crearSonidoAmbiente } from './sonido-ambiente.js';

const m = await (await fetch('/frames/refugio/manifest.json')).json();
const son = crearSonidoAmbiente({ boton: escena.querySelector('.sonido'), seccion: pista, volumen: 0.35 });
const vs = await crearVideoScrubber({
  video, src: '/frames/refugio/' + m.videoScrub.escritorio, fps: m.videoScrub.fps,
  densidad: m.videoScrub.densidad,                     // los fotogramas intercalados de --lentos
  tramos: [[0, 0], [0.09, 0.25], [0.22, 2.85], [0.25, 3.0], [0.42, 3.55], [0.5, 5.85], [0.54, 6.0], [0.76, 6.55],
    [0.88, 7.6], [0.95, 7.83], [1, 7.83]],
  cierre: { desde: 0.94, zoom: 0.02, capa: escena.querySelector('.relevo') },
  alTiempo: (t) => son.mezcla({ volumen: t < 6 ? 1 : 0.6, apagado: t > 7.4 ? 0.5 : 0 }),
});
// progreso: ScrollTrigger (onUpdate: s => { vs.progreso(s.progress); textos.progreso(s.progress); })
// o, sin librerías, la cuenta del sticky (patrones-codigo.md, «Sin GSAP»)
```

- **Tramos:** puntos `[progreso, segundo]`. El motor los une con una curva monótona sin esquinas (Hermite con
  tangentes limitadas): nunca va hacia atrás, no se pasa de un punto y, al cambiar de tramo, frena o acelera en vez de
  pegar un salto de velocidad. Para que un tramo quieto empiece suave, pon un punto un poco antes con casi el mismo
  segundo (`[0.88, 7.6], [0.95, 7.83]`).
- **Margen final:** `margenFinal: 3` por defecto. Buscar el último fotograma dispara `ended`, y hay navegadores que
  entonces enseñan el primero: el scroll llega al final y el plano vuelve al principio.
- **Cierre:** desde `desde` el plano se queda quieto, cierra como mucho un 2,5 % (`zoom`, el motor lo limita) y sube
  4 px; `capa` (un degradado al color de la sección siguiente) pasa de 0 a 1. Va con el progreso **sin suavizar**: en
  un tirón rápido el fundido no se queda atrás. Más zoom ya se lee como zoom de la web, no como la cámara que llega.
- **`alTiempo(t)`:** recibe el segundo de la toma ya suavizado en cada paso (sonido, un contador, algo pegado al plano).

## 7. Sonido (opcional, apagado por defecto)

- Nada se descarga ni suena hasta que la persona pulsa el botón (`aria-pressed`). Sin `src`, genera viento (ruido
  marrón filtrado, 6 s en bucle sin clic); con `src`, un bucle propio o con licencia libre (en los créditos).
- Entra despacio y se va rápido; se calla fuera de vista y con la pestaña oculta, y suspende el contexto de audio cuando
  está callado. `mezcla({ volumen, apagado })` cambia el volumen y un paso bajo (0 abierto, 1 «detrás de un cristal»):
  átalo a `alTiempo` para que el sonido cambie con el plano.
- Para que se calle al salir, la sección siguiente tiene que poder tapar entera la escena (si es más baja que la
  pantalla, la escena nunca sale de vista).
- En la lista de comprobación de la web: el botón se alcanza con el teclado y su estado se lee (`aria-pressed`).

## 8. Menos movimiento y reservas

```css
@media (prefers-reduced-motion: reduce) {
  .pista { height: auto; }  .escena { position: relative; }
  .escena video { display: none; }  .escena .final { display: block; }
  .texto-video { visibility: visible; }  .linea { transform: none; }  .sonido { display: none; }
}
```

Y en JS, `if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;` antes de crear nada: el vídeo ni se
descarga. Se ve el plano **final** con todos los textos en su sitio. Si el motor no puede reproducir (`vs.ok === false`,
iOS en ahorro de batería), deja el póster hasta `vs.alRecuperar`.

## 9. Comprobar

- Capturas en el centro de cada tramo lento (texto legible, sobre su zona) y en el final (relevo).
- Scroll rápido de ida y vuelta: ningún `ended`, nunca el primer fotograma al final.
- Cuatro proporciones (16:9, 16:11, 1:1, móvil vertical): cada texto sigue en su zona o pegado al borde.
- Consola: ni avisos de `video-scrubber` (tramos más largos que el vídeo) ni de `textos-video` (lectura corta).
- Con menos movimiento: el plano final y ninguna petición del MP4.
