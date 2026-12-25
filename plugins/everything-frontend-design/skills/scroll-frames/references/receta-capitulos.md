# Receta: escena fija por capítulos, con índice y etiquetas que siguen al objeto

Para una secuencia larga (5-8 pantallas) que cuenta un producto por partes: cada capítulo tiene su texto, un índice dice
en cuál estás y deja saltar, y unas etiquetas señalan detalles del objeto **mientras la cámara se mueve**.
Código: `scripts/capitulos.js` + `frame-scrubber.js` + `textos-video.js`. Con un capítulo o dos no hace falta: sobra el índice.

## Cuándo
- El objeto se ve de varias formas (lado, arriba, dentro) y hay 3-5 cosas distintas que contar.
- Hay detalles concretos que señalar. Si la etiqueta diría algo que ya dice el texto, no la pongas.

## 1. Ritmo
- **Cada capítulo: entra el texto → se lee con la imagen casi quieta → sale → hueco sin texto en el que la cámara viaja.**
  El hueco es lo que hace que la escena respire: déjalo de 0,5 pantallas o más.
- La imagen va por una curva (`crearCurvaTramos`, de `video-scrubber.js`): lenta con texto, rápida en los huecos.
- `data-desde` del capítulo = cuando su texto **ya está entero** (`data-entra` + lo que tarda en entrar). Así el índice
  nunca deja al visitante en una pantalla vacía.
- Un texto, un tono fijo: el de la imagen mientras se lee. Si la imagen cambia de clara a oscura, hazlo en el hueco.

## 2. Maqueta
Los capítulos son secciones normales, cada una con su foto. El JS añade `fija` solo si hay sitio y se admite movimiento:
sin JS, con menos movimiento o en un móvil tumbado se leen seguidos y la secuencia no se descarga.

```html
<div class="recorrido" style="--pantallas: 8">
  <div class="capa"><div class="escena">
    <canvas aria-hidden="true"></canvas>
    <span class="etiqueta" data-etiqueta="borde" data-entra="0.27" data-sale="0.46">Borde de 4 mm</span>
  </div></div>
  <div class="capa"><nav class="indice" aria-label="Capítulos"><ul>
    <li><a href="#torno">Torno</a></li> …
  </ul></nav></div>
  <section class="cap" id="torno" data-desde="0.27" style="--desde: .27" tabindex="-1">
    <div class="lamina"><div class="texto" data-lectura data-entra="0.215" data-sale="0.47">
      <h2><span class="mascara"><span class="linea">Torneado</span></span> …</h2>
    </div></div>
    <img src="…/0040.webp" width="1440" height="810" alt="…" loading="lazy">
  </section> …
</div>
```

```css
.escena, .etiqueta { display: none; }
.fija { position: relative; height: calc((var(--pantallas) + 1) * 100svh); }
.fija .capa, .fija .cap { position: absolute; inset: 0; pointer-events: none; }
.fija .capa:has(.indice) { z-index: 1; }
.fija .escena { display: block; position: sticky; top: 0; height: 100svh; overflow: clip; }
.fija .lamina { position: sticky; top: 0; height: 100svh; }
.fija .cap img { display: none; }
.fija .texto, .fija .indice { pointer-events: auto; }
/* El capítulo ocupa todo el recorrido y el margen negativo lleva el ancla a su momento */
.fija .cap { scroll-margin-top: calc(var(--desde) * var(--pantallas) * -100svh); }
/* Índice con fondo macizo: se lee sobre cualquier fotograma */
.fija .indice { position: sticky; top: calc(100svh - 60px); height: 60px; background: var(--tinta); color: var(--blanco); }
.fija .indice ul { display: flex; gap: 20px; overflow-x: auto; scrollbar-width: none; }  /* si no cabe, se desliza la barra y no la página */
.fija .indice a { white-space: nowrap; }
.fija .etiqueta { display: block; position: absolute; left: 0; top: 0; width: max-content; max-width: 200px;
  opacity: 0; visibility: hidden; transition: opacity .18s ease, visibility 0s .18s; }
.fija .etiqueta[data-visible] { opacity: 1; visibility: visible; transition: opacity .22s ease; }
/* el punto, a 14 px del borde, en el lado que diga data-lado (derecha | izquierda) */
```
El truco del `scroll-margin-top` negativo es lo que hace que `#torno` funcione con ratón, con teclado, con atrás y
adelante y al abrir la página con el ancla, sin interceptar ningún clic.

## 3. Conectar
```js
const cap = crearCapitulos({ escena, puntos,
  capitulos: recorrido.querySelectorAll('.cap'),
  enlaces: recorrido.querySelectorAll('.indice a'),
  etiquetas: recorrido.querySelectorAll('.etiqueta') });
const seq = await crearFrameScrubber({ canvas, base: '/frames/cuenco/', alDibujar: cap.alDibujar });
// en cada paso de scroll, con el mismo p:
seq.progreso(curva(p)); textos.progreso(p); cap.progreso(p);
```
- La altura cambia al poner `fija`: si la página se abrió con ancla, llama después a `scrollIntoView()` sobre ella.
- Pruébalo con nombres largos y con la letra al 200 % en móvil: el índice se desliza solo hasta el activo.
- El índice activo lleva `aria-current`; dale además otra señal que no sea el color (subrayado, peso).
- Para saltar no hace falta animar el scroll: un salto directo es más rápido y no marea.
- En modo vídeo, pasa tú la caja de la imagen: `cap.imagen({ avance, x, y, w, h })` en px de la escena.

## 4. Los puntos de las etiquetas
`puntos = { borde: { escritorio: [[avance, x, y], …], movil: […] } }`, con `avance` = fotograma / (total − 1) y `x`, `y` en
fracciones 0..1 del fotograma. Aguantan el recorte de `cover` en cualquier proporción.
- **Render 3D propio:** proyecta el punto con la cámara en cada fotograma (`vector.project(camera)`) y guárdalo.
- **Vídeo (IA o rodado):** abre un fotograma de cada 6 y apunta dónde está el detalle. Si la cámara acelera, marca más a
  menudo: con uno de cada 9 el error llegó a 8,6 px; con uno de cada 6 se quedó por debajo de 5 px.
- La toma vertical es otra imagen: sus puntos se marcan aparte. Sin `movil`, se usan los de escritorio.
- `data-sale` antes de que el detalle se tape o se salga del cuadro: el motor no sabe qué hay delante.

El motor coloca la etiqueta a la derecha del punto; si ahí pisa un texto, el índice o el borde, la pasa a la izquierda; y si
tampoco cabe, la esconde. Mira en móvil que no se escondan todas: acorta el texto antes que la letra (16 px).

## 5. Lo que no se pone
- **Palabras gigantes de contorno cruzando la escena.** Quedan vistosas en un vídeo de tres segundos, pero se cruzan con el
  titular y con el objeto. Si el capítulo necesita nombre, ya está en el índice.
- **Etiquetas fijas en la pantalla** mientras el objeto se mueve: señalan el vacío.
- **Índice minúsculo o sin fondo** a un lado: ni se lee ni se acierta con el dedo. Enlaces de 44 px o más.
- **Pantalla de carga hasta el 100 %.** `frame-scrubber` ya enseña el primer fotograma y va rellenando.

## 6. Verificar
Cuatro proporciones (1440×900, 390×844, 1024×768 y 1920×800), recorriendo el tramo en 60 pasos: el punto a menos de 6 px del
detalle, ninguna etiqueta sobre un texto, contraste de 4,5 o más en el peor fotograma, cada enlace deja su texto entero, y al
activar «menos movimiento» se desmonta todo.
