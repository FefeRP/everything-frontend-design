# EFD - Everything Frontend Design

**v1.9.0** · marketplace de skills para Claude Code · [Read in English](README.en.md)

EFD es un conjunto de skills para que Claude Code haga webs e interfaces con carácter propio, no de plantilla. Reúne en
un solo plugin lo aprendido haciendo webs reales, ordenado **por técnica**:
- scroll cinematográfico con vídeo o con frames;
- imágenes y vídeo con IA (con su presupuesto antes de gastar);
- capas con fondo transparente y profundidad sin 3D;
- revelados y transiciones;
- componentes de interfaz hechos a mano (cristal líquido, física de muelles, carruseles…);
- 3D solo cuando hace falta;
- un mapa que baja hasta el edificio;
- y las reglas que salen de webs entregadas.

Una skill maestra, **EFD**, lleva la web entera:
1. recoge el pedido;
2. elige una dirección de estilo para ese cliente;
3. busca la idea de la web;
4. reparte el trabajo entre las demás skills;
5. la monta, la comprueba con capturas y la hace revisar por rondas hasta que deja de parecer genérica.

> Antes se llamaba **the-new-era-websites** (skill maestra `new-era`, palabra clave «NEW ERA»). Ver
> [Si venías de NEW ERA](#si-venías-de-new-era).

## Qué necesitas
- **Claude Code** reciente (con el comando `/plugin`).
- Para los scripts de las skills:
  - **Node 20** o superior;
  - **ffmpeg** en el PATH, o su ruta en las variables `FFMPEG` y `FFPROBE`.
- Para las webs que salen: **npm**. La comprobación con capturas usa Chrome o Chromium con `playwright-core`.

No hace falta ninguna cuenta ni clave para usarlo. Las skills que generan imagen o vídeo con IA de pago te dan antes un
presupuesto y esperan tu sí; nunca gastan solas.

## Instalar
Dentro de Claude Code, escribe:

```
/plugin marketplace add FefeRP/everything-frontend-design
/plugin install everything-frontend-design@everything-frontend-design
```

Reinicia Claude Code (o escribe `/reload-plugins`) y comprueba con `/plugin` que `everything-frontend-design` sale
activo.

Lo mismo desde la terminal:

```
claude plugin marketplace add FefeRP/everything-frontend-design
claude plugin install everything-frontend-design@everything-frontend-design
```

- **Actualizar:** `/plugin marketplace update everything-frontend-design`. Desde la terminal:
  `claude plugin marketplace update everything-frontend-design` y
  `claude plugin update everything-frontend-design@everything-frontend-design`.
- **Desde una copia local:** `git clone https://github.com/FefeRP/everything-frontend-design.git`, luego
  `/plugin marketplace add ./everything-frontend-design` y la misma línea de `/plugin install`.
- **Probar sin instalar:** `claude --plugin-dir everything-frontend-design/plugins/everything-frontend-design`.

## Usar: la palabra clave «EFD»
Empieza el pedido con **`EFD:`** (o usa el comando `/efd`) y cuenta qué negocio es, qué producto y qué tienes ya (fotos,
logo, textos):

```
EFD: landing para un reloj de edición limitada; tengo 4 fotos del producto y el logo; quiero que gire al hacer scroll
```

```
/efd web para un despacho de abogados en Valencia, sobria, con el mapa de la oficina
```

La skill maestra hace esto, en orden:
1. **Brief:** qué es el negocio, para quién, qué es verdad (reseñas, cifras) y qué activos hay.
2. **Dirección de estilo:**
   - elige estilo e intensidad según el cliente, entre dos o tres opciones bien distintas;
   - lo deja escrito en `DESIGN.md`;
   - carga las skills de diseño que tengas instaladas (ver más abajo).
3. **Idea y firma:** el hilo de la web y su momento propio. En una web inmersiva es un momento estrella; en una sobria,
   una firma más callada.
4. **Módulos:** activa solo los que pida el proyecto, cada uno con su motivo en `BRIEF.md`:
   - 3D y WebGL;
   - vídeo con IA;
   - scroll inmersivo;
   - imágenes con IA;
   - biblioteca de componentes;
   - lugar y mapa.

   Una web que no los necesita no arrastra ni 3D ni vídeo.
5. **Activos:** qué imagen o vídeo hace falta, con su coste y dos o tres opciones.
6. **Construir:**
   - con la plantilla (Vite + GSAP + Lenis) o dentro de tu proyecto;
   - antes de usar la API de una librería, consulta su documentación en la versión de tu `package.json`.
7. **Revisar:** capturas en escritorio, móvil y movimiento reducido, la «prueba del genérico» y un revisor
   independiente, por rondas.
8. **Entregar:** con la lista de skills que se cargaron de verdad.

Si solo quieres **un efecto suelto** (un carrusel, un revelado, frames con el scroll), no hace falta «EFD»: pídelo tal
cual y Claude cargará la skill de esa técnica.

## Las skills
Se invocan como `everything-frontend-design:<skill>`.

| Capa | Skill | Para qué |
|---|---|---|
| Dirección | `efd` | La maestra: la web entera, del pedido a la entrega |
| Interfaz | `componentes-interactivos` | Construir y adaptar componentes a mano. Lleva guías de cristal líquido, física de muelles y cómo adaptar un componente a una marca, y motores sin dependencias (muelles, lente de cristal, tarjeta con volteo, carrusel orbital, gama de productos en diagonal que se giran con el dedo, reseñas 3D, indicador de scroll y selector con líquido) |
| Interfaz | `biblioteca-componentes` | Buscar un componente ya hecho en tu propio catálogo, con licencia y autor, y adaptarlo |
| Movimiento | `revelados-y-transiciones` | Imágenes que se descubren, cortinas entre secciones, zoom 2D, titulares por líneas, View Transitions |
| Movimiento | `rastro-cursor` | Fotos que siguen al ratón |
| Movimiento | `lente-revelado` | Lente bajo el cursor (rayos X, interior) y antes/después |
| Profundidad | `parallax-capas` | Capas a distinta velocidad, sombra como capa, fondos por capas que cambian por escena |
| Imagen | `pedir-assets-ia` | Plan de imágenes y vídeo con IA: qué medio para cada cosa, coste antes de generar, prompts y revisión |
| Imagen | `fotos-producto-ia` | Tu producto real en escenas nuevas sin deformarlo |
| Imagen | `recursos-imagen-ia` | Lotes coherentes: objetos con fondo transparente, iconos de marca, texturas, fondos |
| Imagen | `capas-alfa` | Fondo transparente en imagen y vídeo, sin Python ni GPU, y el texto detrás del sujeto |
| Vídeo | `video-ia-para-scroll` | Pedir el clip de IA para una web (modelo, prompt, primer y último fotograma) y revisarlo |
| Vídeo | `scroll-frames` | Frames o vídeo que avanzan con el scroll. El modo vídeo admite tramos de velocidad, textos sobre el vídeo, un final limpio y sonido opcional; las secuencias largas, capítulos con índice y etiquetas que siguen al objeto |
| Vídeo | `seguir-pantalla` | Poner contenido real sobre una pantalla que sale en un vídeo |
| Vídeo | `video-desde-html` | Convertir HTML, CSS y JS en vídeo (redes, bucles, capas con transparencia) |
| 3D | `escena-3d-gltf` | Un modelo 3D que el visitante gira o configura |
| 3D | `envase-giratorio` | Lata o botella que gira sin 3D |
| Lugar | `mapa-zoom-ubicacion` | Del mapa de la ciudad al edificio con el scroll |

## Funciona mejor con skills de diseño
EFD pone la técnica, los activos y la comprobación. El diseño fino lo deciden las skills de diseño que tengas
instaladas:
- **Dirección visual:** `frontend-design`, [`taste-skill`](https://github.com/Leonxlnx/taste-skill) e `impeccable`.
- **Paletas, fuentes y guías UX:** `ui-ux-pro-max`.
- **Detalle e interacción:** `emil-design-eng`, `animate` y `apple-design`.
- **Textos, tipografía y credibilidad** (que parezca una empresa seria): `taste-copywriting` (de `taste-skill`),
  `better-writing`, `better-typography`, `better-layout` (espaciado y agrupación) y `better-ui` (radios, sombras,
  iconos) de [jakubkrehel/skills](https://github.com/jakubkrehel/skills) y `cro` de
  [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills). Van con la lista de acabado de la
  maestra (pie, 404, lo legal en España, favicon, vista al compartir).
- **API de librerías y plataforma web:** [`find-docs`](https://github.com/upstash/context7) y
  [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance).

EFD las carga con la herramienta Skill en cada fase y dice en la entrega cuáles usó. Ninguna es obligatoria, pero el
resultado es claramente mejor con ellas. La tabla completa del reparto está en
[reparto-skills-diseno.md](plugins/everything-frontend-design/skills/efd/references/reparto-skills-diseno.md).

## Si venías de NEW ERA
En la 1.5.0 el marketplace cambió de nombre. Antes se llamaba `the-new-era-websites`.

| Antes | Ahora |
|---|---|
| Marketplace y plugin `the-new-era-websites` | `everything-frontend-design` |
| Skill maestra `new-era` | `efd` |
| Palabra clave `NEW ERA:` y comando `/new-era` | `EFD:` y `/efd` |
| Skills `the-new-era-websites:<skill>` | `everything-frontend-design:<skill>` |

«NEW ERA:», `/new-era`, «WEB PREMIUM:» y `/web-premium` siguen funcionando como alias hasta la 2.0.

Para cambiar al nombre nuevo:

```
/plugin uninstall the-new-era-websites@the-new-era-websites
/plugin marketplace remove the-new-era-websites
/plugin marketplace add FefeRP/everything-frontend-design
/plugin install everything-frontend-design@everything-frontend-design
```

## Cómo se ha probado
- **Validación:** el marketplace y el plugin pasan la validación estricta de Claude Code.
- **Instalación:** se ha instalado desde cero en una configuración vacía de Claude Code.
- **Motores:** cada uno se ha probado en Chrome en escritorio, móvil, táctil y movimiento reducido, midiendo por
  píxeles contra resultados conocidos.
- **Scripts de imagen y vídeo:** se han medido con entradas de verdad conocida:
  - recortes con alfa;
  - sombra como capa;
  - seguimiento de pantallas;
  - frames intercalados.

Lo que aún no está probado y los cambios de cada versión, en el [CHANGELOG](CHANGELOG.md).

## Licencia
Código y textos: [MIT](LICENSE). Las ideas de terceros adaptadas (y reescritas) están en [CREDITOS.md](CREDITOS.md).
