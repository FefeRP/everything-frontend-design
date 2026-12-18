# Acabado profesional: que parezca una empresa seria, no solo una web bonita

Una web bonita puede seguir pareciendo una maqueta. Lo que la hace parecer de una empresa consolidada es lo que rodea al
diseño: datos que se pueden comprobar, textos con voz propia, estados que nadie diseñó, el pie, lo legal y los detalles
que el navegador enseña (icono, título, vista al compartir). Esta lista va **en el paso 7** (después de que la página
funcione) y cada punto se marca con su prueba en el `BRIEF.md`.

**Antes de marcar un solo punto, carga con la herramienta `Skill` las que estén en la lista de skills de la sesión:**
`cro`, `better-writing`, `better-typography`, `taste-skill:taste-copywriting`, `better-layout` y `better-ui`. Leer esta lista no las sustituye: cada una
trae su propio método y sus comprobaciones. Si falta alguna, dilo en la entrega.

Quién lo revisa:
- **Credibilidad y conversión**: la skill `cro`, si está instalada. Audita la propuesta de valor, la prueba social, las
  objeciones, las garantías y los formularios.
- **Textos de interfaz**: `better-writing`, si está instalada. Hace inventario de los textos, un solo vocabulario, errores que
  dicen cómo arreglarlo, estados vacíos y confirmaciones.
- **Textos de la página**: `taste-skill:taste-copywriting`.
- **Tipografía medida**: `better-typography`. Escala, interlineado por función, medida de 60-75 caracteres y
  `tabular-nums` en cifras que cambian.
- **Espaciado y estructura**: `better-layout`. Grupos separados por espacio (entre grupos, el doble que dentro), bordes de
  alineación compartidos, una acción principal por vista y nada que se corte al traducir o estrechar.
- **Superficies e iconos**: `better-ui`. Radio exterior = radio interior + relleno, alineación óptica, sombras en capas en
  vez de bordes de adorno, contorno de 1 px en fotos, un trazo de icono acorde al texto y hover solo con puntero.

Lo de abajo es el suelo: vale aunque no haya ninguna skill.

## 1. Credibilidad: todo lo que se afirma se puede comprobar
- [ ] **Nada inventado.**
  - No van ni testimonios, ni cifras («+500 clientes»), ni logos de clientes, ni premios, ni «visto en», ni valoraciones con estrellas.
  - Si el cliente no lo ha dado, la sección no va o lleva un hueco marcado para que lo rellene. Nunca un relleno verosímil.
- [ ] **Prueba social con nombre.**
  - Cada cita lleva nombre, cargo y empresa, o un caso concreto (qué problema, qué se hizo, qué cambió, con su cifra).
  - Mejor una prueba fuerte a pantalla completa que tres tarjetas con avatar ([direcciones-de-estilo.md](direcciones-de-estilo.md), §6).
- [ ] **Datos de una empresa real**, visibles sin buscar:
  - razón social o nombre comercial;
  - dirección física si atiende en un local;
  - teléfono y correo reales, y el horario;
  - en un negocio local, el mapa o el enlace a su ficha.
- [ ] **Lo que pasa después del botón**: qué recibe, en cuánto tiempo, si tiene coste, si hay permanencia. Con precios, poner al lado sus condiciones (IVA incluido o no, periodo).
- [ ] **Objeciones respondidas** donde se decide: garantía, devoluciones, plazos, quién hace el trabajo. No en una FAQ escondida al final.

## 2. Textos con voz de marca
- [ ] El hero se entiende en tres segundos: qué es, para quién y un dato que la imagen no cuenta. Sin eslóganes vacíos («Impulsamos tu futuro»).
- [ ] Un mismo nombre para cada cosa en toda la web (si es «presupuesto» en el menú, no es «cotización» en el formulario).
- [ ] Botones con verbo y objeto («Pedir presupuesto», «Ver la carta»), nunca «Enviar», «Más info» o «Haz clic aquí». La misma acción se llama igual en el botón y en el aviso de después.
- [ ] Errores que dicen qué pasó y cómo arreglarlo, junto al campo y sin disculpas («Falta el teléfono: lo necesitamos para confirmar la cita»).
- [ ] Sin tics de texto de IA:
  - «En un mundo…», «Descubre…», «Lleva tu X al siguiente nivel», «sin complicaciones»;
  - tríadas de adjetivos;
  - guiones largos en cada frase;
  - exclamaciones.
- [ ] Tuteo o usted, uno solo, en toda la web, igual que el cliente habla con sus clientes.

## 3. Estados que nadie diseña (y son los que delatan)
- [ ] Botones: reposo, hover (solo con puntero fino), pulsado, foco visible, desactivado y **cargando** (el botón no cambia de ancho).
- [ ] Formulario:
  - validación al salir del campo, no mientras se escribe;
  - mensaje de **éxito** que dice qué pasa ahora;
  - **error de red** con reintento y sin perder lo escrito.
- [ ] Listas, catálogos y buscadores: vacío (con la acción que lo llena), uno, muchos, cargando y error.
- [ ] Textos largos (nombres, direcciones, traducciones), sin datos y en móvil estrecho: lo revisa `break-ui`.

## 4. El pie y las páginas de servicio
- [ ] **Pie trabajado**, no una línea de copyright. Lleva:
  - los datos de contacto;
  - la navegación secundaria;
  - las redes que de verdad usa;
  - los enlaces legales;
  - el año que se calcula solo.
- [ ] **Página 404 con la marca**: dice que esa página no existe, ofrece volver al inicio o buscar, y lleva las dos o tres páginas más visitadas.
- [ ] Las páginas legales siguen la plantilla de la web (no texto pegado sin estilo) y llevan un índice si son largas.

## 5. Lo legal en España
Los textos legales los da o los revisa el cliente (o su gestoría). Aquí se comprueba que **existan y se enlacen**, no se
redactan como si fueran asesoría jurídica.
- [ ] **Aviso legal** (LSSI-CE, art. 10):
  - titular, NIF, domicilio y correo de contacto;
  - inscripción en el registro mercantil si es sociedad;
  - colegio y número si es una profesión colegiada.
- [ ] **Política de privacidad** (RGPD y LOPDGDD):
  - responsable, finalidades, base legal, plazos y destinatarios;
  - los derechos y cómo ejercerlos;
  - la posibilidad de reclamar ante la AEPD.
- [ ] **Cada formulario** lleva la información básica de primera capa junto al botón y la casilla de aceptación **sin marcar**, con enlace a la política.
- [ ] **Cookies** (guía de la AEPD):
  - nada que no sea técnico se carga antes de aceptar (analítica, píxeles, vídeos de terceros, mapas que ponen cookies);
  - «Aceptar» y «Rechazar» van al mismo nivel y con el mismo peso visual;
  - hay una página de política de cookies y un enlace en el pie para cambiar la elección.
- [ ] Tienda: condiciones de venta, envíos, devoluciones (14 días de desistimiento) y el precio final con IVA.

## 6. Lo que enseña el navegador
- [ ] **Favicon completo**:
  - `favicon.ico` (32×32);
  - `icon.svg` que se adapte con `prefers-color-scheme` si el logo lo permite;
  - `apple-touch-icon.png` (180×180, con fondo, sin transparencia);
  - `manifest.webmanifest` con iconos de 192 y 512 si la web se puede instalar.
- [ ] `<title>` único por página («Servicio — Marca», no «Inicio»).
- [ ] `meta description` escrita para esa página.
- [ ] `lang` correcto.
- [ ] `theme-color` del fondo de la marca.
- [ ] **Vista al compartir**: `og:title`, `og:description`, `og:image` de 1200×630 hecha para compartir (marca y titular legible, no el póster del vídeo recortado), `og:url` y `twitter:card=summary_large_image`. Se comprueba con la URL publicada.
- [ ] Datos estructurados (`Organization`, `LocalBusiness`, `Product`) con datos reales: lo hace `claude-seo` si está.

## 7. Consistencia (lo que distingue una empresa de un collage)
- [ ] Una sola escala de espacios y de tamaños de texto en tokens (`DESIGN.md`). Ningún valor suelto («margin: 37px»).
- [ ] Un solo radio por tipo de pieza, un solo estilo de icono (grosor y relleno), una sola sombra por nivel.
- [ ] Componentes iguales se comportan igual en toda la web (todas las tarjetas de servicio enlazan igual, todos los enlaces del texto se ven igual).
- [ ] Fotos con el mismo tratamiento (luz, color, encuadre); si mezclan stock e IA, que no se note el cambio.
- [ ] Cifras con `font-variant-numeric: tabular-nums` en precios, tablas y contadores.
- [ ] Superficies anidadas con radio concéntrico (exterior = interior + relleno) y sin bordes que solo fingen profundidad.
- [ ] Separación entre grupos al menos el doble que dentro de cada grupo; una sola acción principal por vista.
