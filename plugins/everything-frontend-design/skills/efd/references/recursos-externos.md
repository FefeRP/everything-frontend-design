# Recursos externos: webs y apps que pueden servir (no se instalan)

No son skills ni forman parte del método. Son herramientas de terceros, casi todas de pago o con cuenta, que en un caso
concreto ahorran trabajo. **Nada de pago sin el sí del cliente**, y ninguna sustituye a lo que ya hace este marketplace.
Precios revisados el 18-12-2026: compruébalos antes de proponerlos.

| Recurso | Qué es | Coste | Cuándo usarlo | Qué ya lo cubre aquí |
|---|---|---|---|---|
| [Ditther](https://ditther.com) | App web de efectos para foto y vídeo: dither, semitono, ASCII, pixel art, duotono, glitch, distorsión. Tiene MCP. | Herramientas básicas gratis y sin cuenta; el MCP pide Pro (24 $/trimestre, 48 $/año o 79 $ de por vida) | Una dirección de estilo que pida textura de impresión o retro (semitono, dither) sobre fotos ya elegidas: se usa **la web**, se exportan las imágenes y entran como un activo más | Un semitono o dither en vivo se hace mejor con un shader propio (`webgl-animation-skills:shader-glsl`), que pesa menos y responde al scroll |
| [Ultramock](https://www.ultramock.io) | Editor 3D en el navegador de maquetas de dispositivos con cámara animada y profundidad de campo; saca imagen y vídeo. | Gratis con marca de agua (720p, 5 imágenes y 1 vídeo por semana); Pro 20 $/mes | Escaparate rápido de una app o web en un móvil o portátil cuando no hay tiempo de montar la escena | `escena-3d-gltf` (maqueta 3D propia), `seguir-pantalla` (pantalla real en un vídeo), `video-desde-html` |
| [Backgrounds Supply](https://backgrounds.supply) | Biblioteca de unos 2.500 fondos (degradados, fondos generados) en PNG 3K-4K y unos 36 vídeos. | ~200 gratis en `/freebies`; todo por 49 $ una vez; uso comercial sí, reventa no | Un fondo de remate para una pieza fija (OG, portada, maqueta) cuando no merece generarlo | Fondos por capas generados (`parallax-capas`, `fondo-capas.js`) y `recursos-imagen-ia` (fondos y texturas de marca) |
| [Animos](https://animos.app) | Plantillas de animación en bucle para presentar maquetas; saca MP4 o WebM. No genera código web. | Gratis a 720p sin cuenta; Pro de pago (precio sin verificar en su web) | Un vídeo corto para enseñar la web terminada (portafolio, redes) | `video-desde-html` (la web real convertida en vídeo) |

## Reglas
- **Ditther por MCP, no.** Su MCP abre la app en un Chrome oculto y ejecuta el código remoto del servicio con las fotos que
  le pases, se baja la última versión en cada arranque (`npx -y` sin versión fija), busca ficheros en las carpetas del
  usuario y cambia la configuración de varios editores al instalarse. Si hace falta el efecto, se usa la web a mano.
- Un fondo o una maqueta descargados se tratan como cualquier activo: licencia apuntada en los créditos y peso dentro
  del presupuesto de [base-tecnica.md](base-tecnica.md).
- Si el resultado se nota «de catálogo» (el mismo fondo que en mil webs), falla la prueba del genérico: mejor generarlo.
