// capitulos.js: índice de capítulos y etiquetas ancladas al objeto para una escena fija que avanza con el scroll.
// Sin dependencias. Va con frame-scrubber.js (o video-scrubber.js) y textos-video.js.
//
// - Índice: enlaces de verdad (#capitulo). Sin JS también llevan a su sitio; aquí solo se marca el activo (aria-current).
// - Etiquetas: cada una sigue un punto de la imagen (fracciones 0..1 del fotograma) aunque la cámara se mueva y aunque
//   `cover` recorte. Se mueven con el fotograma que SE VE, no con el pedido: si una imagen tarda, no se adelantan.
// - Una etiqueta nunca pisa el texto que se está leyendo ni se sale: cambia de lado y, si no cabe, se esconde.
//
//   const cap = crearCapitulos({ escena, capitulos: escena.parentElement.querySelectorAll('.cap'),
//     enlaces: indice.querySelectorAll('a'), etiquetas: escena.querySelectorAll('.etiqueta'), puntos });
//   const seq = await crearFrameScrubber({ canvas, base, alDibujar: cap.alDibujar });
//   // en el mismo sitio que seq.progreso(...): cap.progreso(p)
//
// Maqueta y CSS en references/receta-capitulos.md.
// puntos = { borde: { escritorio: [[avance, x, y], …], movil: [[…]] }, … }   avance = fotograma / (total - 1)

const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** Punto [x, y] en un avance dado, en línea recta entre las dos claves que lo rodean. */
export function puntoEn(claves, a) {
  if (a <= claves[0][0]) return [claves[0][1], claves[0][2]];
  for (let k = 1; k < claves.length; k++) {
    const [a1, x1, y1] = claves[k];
    if (a <= a1) {
      const [a0, x0, y0] = claves[k - 1];
      const t = (a - a0) / (a1 - a0);
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
  }
  const u = claves[claves.length - 1];
  return [u[1], u[2]];
}

export function crearCapitulos({
  escena,                 // el elemento fijo (sticky o pin) donde se ve la imagen
  capitulos,              // elementos con id, data-desde (progreso 0..1)
  enlaces = [],           // <a href="#id"> del índice
  etiquetas = [],         // elementos con data-etiqueta (clave en `puntos`), data-entra y data-sale (progreso)
  puntos = {},
  lectura = '[data-lectura]', // dentro de cada capítulo: el texto que ninguna etiqueta puede pisar (quieto en la escena)
  separacion = 14,        // px entre el punto y la etiqueta (y aire mínimo con el texto y los bordes)
  alCambiar = null,       // (id | null) => {}
} = {}) {
  if (!escena) throw new Error('capitulos: falta `escena`');
  const caps = [...capitulos].map((el) => ({ el, id: el.id, desde: Number(el.dataset.desde) }));
  for (const [i, c] of caps.entries()) {
    if (!c.id || !Number.isFinite(c.desde)) throw new Error('capitulos: cada capítulo necesita id y data-desde');
    if (i && c.desde <= caps[i - 1].desde) throw new Error(`capitulos: «${c.id}» tiene que empezar después de «${caps[i - 1].id}»`);
  }
  const links = [...enlaces];
  const ets = [...etiquetas].map((el) => {
    const claves = puntos[el.dataset.etiqueta];
    if (!claves?.escritorio?.length) throw new Error(`capitulos: no hay puntos para «${el.dataset.etiqueta}»`);
    const entra = Number(el.dataset.entra), sale = Number(el.dataset.sale);
    if (!(sale > entra)) throw new Error(`capitulos: «${el.dataset.etiqueta}» necesita data-entra y data-sale (mayor)`);
    return { el, claves, entra, sale, w: 0, h: 0, visible: null, lado: '' };
  });

  // Se evitan los textos de TODOS los capítulos, no solo el del activo: el siguiente ya está entrando cuando el activo
  // aún no ha cambiado. Así las zonas son fijas y solo se miden al cambiar de tamaño, nunca durante el scroll.
  // Del índice cuenta la lista entera: si no cabe y se desliza, sus enlaces cambian de sitio pero la barra no.
  const lista = links[0]?.closest('ul, ol, nav') ?? null;
  const ocupan = [...caps.flatMap((c) => [...c.el.querySelectorAll(lectura)]), ...(lista ? [lista] : links)];

  let activo;              // undefined hasta el primer progreso
  let p = 0;
  let imagen = null;       // { avance, x, y, w, h, variante } en px CSS de la escena
  let zonas = [];          // dónde hay texto o índice, en px de la escena
  let ancho = 0, alto = 0;

  function medirZonas() {
    const e = escena.getBoundingClientRect();
    ancho = e.width; alto = e.height;
    zonas = [];
    for (const el of ocupan) {
      const r = el.getBoundingClientRect();
      if (r.width) zonas.push({ x0: r.left - e.left, y0: r.top - e.top, x1: r.right - e.left, y1: r.bottom - e.top });
    }
  }
  function medirEtiquetas() {
    for (const t of ets) { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; }
  }

  const libre = (x0, y0, w, h) => {
    const m = separacion / 2;
    if (x0 < m || y0 < m || x0 + w > ancho - m || y0 + h > alto - m) return false;
    return !zonas.some((z) => x0 - m < z.x1 && x0 + w + m > z.x0 && y0 - m < z.y1 && y0 + h + m > z.y0);
  };

  function colocar() {
    if (!imagen) return;
    for (const t of ets) {
      let ver = p >= t.entra && p < t.sale;
      if (ver) {
        const claves = t.claves[imagen.variante]?.length ? t.claves[imagen.variante] : t.claves.escritorio;
        const [fx, fy] = puntoEn(claves, imagen.avance);
        const px = imagen.x + fx * imagen.w, py = imagen.y + fy * imagen.h;
        const y0 = py - t.h / 2;
        // conserva el lado mientras quepa, para que no salte de uno a otro
        const orden = t.lado === 'izquierda' ? ['izquierda', 'derecha'] : ['derecha', 'izquierda'];
        const lado = orden.find((l) => libre(l === 'derecha' ? px + separacion : px - separacion - t.w, y0, t.w, t.h));
        if (!lado) ver = false;
        else {
          if (lado !== t.lado) { t.lado = lado; t.el.dataset.lado = lado; }
          t.el.style.transform = `translate3d(${(lado === 'derecha' ? px + separacion : px - separacion - t.w).toFixed(1)}px, ${y0.toFixed(1)}px, 0)`;
        }
      }
      if (ver !== t.visible) { t.visible = ver; t.el.toggleAttribute('data-visible', ver); }
    }
  }

  // Índice más ancho que la pantalla (nombres largos, letra grande): se desliza él, nunca la página, hasta el activo.
  function centrarEnlace() {
    const a = links.find((l) => l.hasAttribute('aria-current'));
    if (!a || !lista || lista.scrollWidth <= lista.clientWidth) return;
    const l = lista.getBoundingClientRect(), r = a.getBoundingClientRect();
    lista.scrollLeft += r.left + r.width / 2 - (l.left + l.width / 2);
  }

  const ro = new ResizeObserver(() => { medirEtiquetas(); medirZonas(); colocar(); centrarEnlace(); });
  // la fuente llega tarde y cambia el tamaño: se vigilan también los textos y las etiquetas (y se mide al empezar)
  for (const el of [escena, ...ocupan, ...ets.map((t) => t.el)]) ro.observe(el);

  function progreso(valor) {
    p = limitar(valor, 0, 1);
    let id = null;
    for (const c of caps) if (p >= c.desde - 0.001) id = c.id; // -0,001: el scroll redondea a px
    if (id !== activo) {
      activo = id;
      for (const a of links) {
        if (id && a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      }
      centrarEnlace();
      alCambiar?.(id);
    }
    colocar();
  }

  return {
    progreso,
    /** Para crearFrameScrubber({ alDibujar }): sigue al fotograma pintado. */
    alDibujar({ i, x, y, w, h, escala, manifest, variante }) {
      const movil = variante === manifest.variantes.movil;
      imagen = { avance: i / Math.max(1, manifest.frames - 1), x: x / escala, y: y / escala, w: w / escala, h: h / escala, variante: movil ? 'movil' : 'escritorio' };
      colocar();
    },
    /** Para el modo vídeo u otro motor: { avance, x, y, w, h, variante } con la caja de la imagen en px de la escena. */
    imagen(datos) { imagen = { variante: 'escritorio', ...datos }; colocar(); },
    get activo() { return activo ?? null; },
    destruir() {
      ro.disconnect();
      for (const a of links) a.removeAttribute('aria-current');
      for (const t of ets) { t.el.removeAttribute('data-visible'); t.el.removeAttribute('data-lado'); t.el.style.transform = ''; }
    },
  };
}
