// gama-diagonal.js: una gama corta de productos (3-10; con 2 el vecino no llega a verse) en fila diagonal e infinita, y cada uno se puede girar para verle el
// reverso. El de delante, grande y nítido; los demás se alejan más pequeños, inclinados y desenfocados. Sin dependencias.
//
// Tres gestos que no se pisan:
//   - arrastrar el producto de DELANTE lo gira sobre su eje (los demás no se mueven);
//   - arrastrar cualquier otro sitio (fondo o vecinos) desliza la fila con inercia y encaja en el más cercano;
//   - el scroll vertical de la página sigue siendo de la página (`touch-action: pan-y pinch-zoom`). Se puede enganchar con desplazar().
// Todo lo que hace el arrastre lo hacen también los botones (anterior, siguiente, ver el reverso) y el teclado.
//
//   <section class="gama" aria-label="Colores">
//     <div data-gama-rueda aria-hidden="true"> … texto en círculo (SVG) … </div>
//     <ul>
//       <li>
//         <div data-gama-pieza>                      ← lo que se mueve (con tamaño por CSS)
//           <div data-gama-cuerpo> … </div>          ← lo que gira: un canvas (alGirar) o dos caras por CSS
//           <canvas data-gama-lejos></canvas>        ← opcional: copia YA desenfocada (ver copiaLejana)
//         </div>
//         <div data-gama-texto> nombre, datos, enlace </div>   ← no se mueve; solo se ve el del producto de delante
//       </li> …
//     </ul>
//     <button data-gama-anterior>Anterior</button> <button data-gama-siguiente>Siguiente</button>
//     <button data-gama-reverso>Ver el reverso</button> <p data-gama-estado class="solo-lector"></p>
//   </section>
//
//   import { crearGamaDiagonal, copiaLejana } from './gama-diagonal.js';
//   const gama = crearGamaDiagonal(document.querySelector('.gama'), {
//     alGirar: (i, vueltas) => envases[i].girar(-vueltas),   // con envase-giratorio.js; sin alGirar, el cuerpo gira con rotateY
//   });
//   // gama.ir(2) · siguiente() · anterior() · reverso(true|false) · desplazar(pasos) · indice · total · destruir()
//
// - El motor pone `data-gama-activa` en el contenedor y `data-delante` en el <li> de delante: el CSS del carrusel cuelga de
//   ahí. Sin JavaScript queda la lista entera, que se maqueta como rejilla.
// - El desenfoque NO se anima con `filter`: se cruza por opacidad con una copia ya desenfocada.
// - Bucle solo mientras algo se mueve y a la vista. Con prefers-reduced-motion, cambios inmediatos y sin paralaje.

const envolver = (d, n) => d - n * Math.round(d / n);           // distancia más corta en una fila circular
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const suave = (x, a, b) => { const t = limitar((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Copia desenfocada y barata de un canvas o una imagen: se reduce mucho y se vuelve a ampliar (sin ctx.filter, que Safari no tiene). */
export function copiaLejana(fuente, destino, { fuerza = 1, ancho = 220 } = {}) {
  const w = fuente.naturalWidth || fuente.width, h = fuente.naturalHeight || fuente.height;
  if (!w || !h) return destino;
  const lienzo = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(a)); c.height = Math.max(1, Math.round(b)); return c; };
  const pasar = (de, a) => { const g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, a.width, a.height); g.drawImage(de, 0, 0, a.width, a.height); return a; };
  const min = Math.max(8, 44 / fuerza);
  let c = fuente, a = w;
  while (a / 2 > min) { a /= 2; c = pasar(c, lienzo(a, (a * h) / w)); }           // a mitades: sin dientes
  c = pasar(c, lienzo(min, (min * h) / w));
  while (a * 2 < ancho) { a *= 2; c = pasar(c, lienzo(a, (a * h) / w)); }          // y de vuelta, también a mitades
  destino.width = ancho; destino.height = Math.round((ancho * h) / w);
  return pasar(c, destino);
}

export function crearGamaDiagonal(contenedor, {
  inicio = 0,
  pendiente = -0.3,          // caída por px avanzado hacia la derecha: negativo = la fila sube hacia la derecha
  separacion = 0.29,         // hueco entre productos, en fracción del ancho del contenedor…
  separacionMin = 1.12,      // …pero nunca menos (ni más, separacionMax) que tantas veces el ancho de una pieza
  separacionMax = 1.75,
  escalas = [1, 0.72, 0.56], // tamaño según la distancia al de delante (0, 1, 2 puestos)
  inclinacion = [-5, 9, -12, 7, -8, 11],  // grados de cada producto; se repite si hay más
  sensibilidad = 1.4,        // anchos de pieza que hay que arrastrar para dar una vuelta entera
  paradas = 2,               // en cuántas posiciones encaja el giro por vuelta (2 = frente y reverso; 4 = también los lados)
  paralaje = 16,             // px que se acercan los productos con el ratón (0 = nada)
  ladeo = 7,                 // grados que se ladea el que está bajo el ratón
  gradosRueda = 24,          // grados que gira la rueda de texto por producto
  entrada = true,            // al cargar, entran desde ángulos distintos
  textoReverso = ['Ver el reverso', 'Volver al frente'],
  anunciar = (li, i, n) => `${li.querySelector('[data-gama-nombre], h2, h3')?.textContent.trim() ?? ''}, ${i + 1} de ${n}`,
  alGirar = null,            // (indice, vueltas) => {} ; positivo = el frente se va hacia la derecha
  alCambiar = null,          // (indice) => {}
} = {}) {
  const lis = [...contenedor.querySelectorAll('[data-gama-pieza]')].map((p) => p.closest('li') || p.parentElement);
  const n = lis.length;
  const vacio = { total: 0, indice: 0, ir() {}, siguiente() {}, anterior() {}, reverso() {}, desplazar() {}, destruir() {} };
  if (!n) return vacio;
  const uno = (s) => contenedor.querySelector(s);
  const piezas = lis.map((li) => li.querySelector('[data-gama-pieza]'));
  const cuerpos = piezas.map((p) => p.querySelector('[data-gama-cuerpo]') || p.firstElementChild);
  const lejos = piezas.map((p) => p.querySelector('[data-gama-lejos]'));
  const rueda = uno('[data-gama-rueda]'), bAnt = uno('[data-gama-anterior]'), bSig = uno('[data-gama-siguiente]');
  const bRev = uno('[data-gama-reverso]'), estado = uno('[data-gama-estado]');
  const reducido = matchMedia('(prefers-reduced-motion: reduce)');
  const ratonFino = matchMedia('(hover: hover) and (pointer: fine)');
  const tocados = [contenedor, ...piezas, ...cuerpos, ...lejos, rueda].filter(Boolean);
  const estilos = tocados.map((e) => e.getAttribute('style'));
  const textoOriginal = bRev?.textContent;

  // --- Muelles: un solo bucle para todos. Paso fijo de 1/120 s: igual a 60, 90 o 120 Hz. ---
  const muelle = (k, c, x = 0, fin = 0.001) => ({ k, c, x, v: 0, o: x, fin });
  const pos = muelle(95, 19.5, inicio, 0.0008);                    // amortiguado al límite: la fila no rebota
  const giros = lis.map(() => muelle(120, 17, 0, 0.0008));         // un pellizco de inercia al soltar el producto
  const px = muelle(70, 15), py = muelle(70, 15), encima = muelle(170, 22);
  const lx = muelle(110, 18), ly = muelle(110, 18);
  const llegada = muelle(26, 10.2, entrada && !reducido.matches ? 0 : 1, 0.002); llegada.o = 1;
  const todos = [pos, ...giros, px, py, encima, lx, ly, llegada];
  const H = 1 / 120;
  let raf = 0, antes = 0, acum = 0, visible = true, vivo = true;

  function tic(ahora) {
    raf = 0;
    acum += Math.min((ahora - antes) / 1000, 1 / 15); antes = ahora;
    while (acum >= H) {
      for (const m of todos) { if (m.cogido) continue; m.v += (-m.k * (m.x - m.o) - m.c * m.v) * H; m.x += m.v * H; }
      acum -= H;
    }
    let sigue = false;
    for (const m of todos) {
      if (m.cogido) continue;
      if (Math.abs(m.x - m.o) < m.fin && Math.abs(m.v) < m.fin * 12) { m.x = m.o; m.v = 0; } else sigue = true;
    }
    pintar(!sigue);
    if (sigue) mover();
  }
  function mover() {
    if (raf || !vivo) return;
    if (reducido.matches) { for (const m of todos) if (!m.cogido) { m.x = m.o; m.v = 0; } pintar(true); return; }
    if (!visible) return;
    const t = performance.now(); if (t - antes > 100) { antes = t; acum = 0; }
    raf = requestAnimationFrame(tic);
  }

  // --- Medidas y pintado ---
  let W = 1, A = 1, B = 1, paso = 1, extra = 0, indice = -1;
  function medir() {
    W = contenedor.clientWidth || 1; A = piezas[0].offsetWidth || 1; B = piezas[0].offsetHeight || 1;
    paso = limitar(W * separacion, A * separacionMin, A * separacionMax);
  }
  const escalaA = (d) => { const i = Math.min(Math.floor(d), escalas.length - 1), s = Math.min(i + 1, escalas.length - 1); return escalas[i] + (escalas[s] - escalas[i]) * suave(d - i, 0, 1); };
  const girado = [];
  const colocacion = (i) => {
    const d = n > 1 ? envolver(i - pos.x - extra, n) : 0, l = Math.abs(d);
    return { d, l, x: d * paso, y: d * paso * pendiente, e: escalaA(l), a: inclinacion[i % inclinacion.length] * (0.55 + 0.45 * Math.min(l, 1.6)) };
  };
  function pintar(alPararse = false) {
    for (let i = 0; i < n; i++) {
      const p = colocacion(i), cerca = 1 - Math.min(p.l, 1), z = 1 - 0.55 * Math.min(p.l, 2) / 2;
      // cada uno llega un poco después que el anterior, desde abajo y con más ángulo
      const t = limitar(llegada.x * 1.5 - Math.min(p.l, 2) * 0.25, 0, 1), falta = 1 - t;
      const x = p.x + px.x * paralaje * z + Math.sign(p.d || 0) * falta * paso * 0.5;
      const y = p.y + py.x * paralaje * 0.6 * z + falta * B * 0.55;
      const a = p.a + falta * (i % 2 ? 26 : -26);
      const e = p.e * (1 + 0.035 * encima.x * cerca);
      const s = piezas[i].style;
      // con pocos productos, el que salta de un extremo al otro lo hace ya invisible
      const op = n > 1 ? 1 - suave(p.l, n / 2 - 0.38, n / 2 - 0.06) : 1;
      const fuera = op < 0.01 || Math.abs(x) - A * e > W * 0.5 + A * 0.5;
      s.visibility = fuera ? 'hidden' : 'visible';
      if (!fuera) {
        s.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) rotate(${a.toFixed(3)}deg) scale(${e.toFixed(4)})`
          + (encima.x > 0.001 && cerca > 0.5 ? ` perspective(${Math.round(A * 4)}px) rotateX(${(-ly.x * ladeo * encima.x).toFixed(3)}deg) rotateY(${(lx.x * ladeo * encima.x).toFixed(3)}deg)` : '');
        s.opacity = op.toFixed(3);
        s.zIndex = String(100 - Math.round(p.l * 10));
        if (lejos[i]) {
          // primero sube la copia desenfocada y después se va la nítida: nunca se transparentan las dos
          lejos[i].style.opacity = suave(p.l, 0.3, 0.85).toFixed(3);
          const nitido = 1 - suave(p.l, 0.6, 1);
          cuerpos[i].style.opacity = nitido.toFixed(3);
          cuerpos[i].style.visibility = nitido < 0.01 ? 'hidden' : 'inherit';     // una capa menos que componer
          lejos[i].style.visibility = p.l < 0.3 ? 'hidden' : 'inherit';
        }
      }
      const v = giros[i].x;
      // mientras se mueve, el que no se ve (fuera, o tapado por su copia) no gasta: se pone al día al volver o al pararse
      const tapado = fuera || (lejos[i] && p.l > 0.97);
      if (girado[i] !== v && (!tapado || alPararse || girado[i] === undefined)) {
        girado[i] = v;
        if (alGirar) alGirar(i, v); else cuerpos[i].style.transform = `rotateY(${(v * 360).toFixed(2)}deg)`;
      }
    }
    if (rueda) rueda.style.transform = `rotate(${(-(pos.x + extra) * gradosRueda).toFixed(3)}deg)`;
    marcar(Math.round(pos.x + extra));
  }

  // --- Qué producto está delante (para el texto, el teclado y el lector de pantalla) ---
  const alReves = (i) => Math.abs(envolver(giros[i].o, 1)) > 0.25;
  function marcarReverso() {
    const r = alReves(indice);
    lis[indice].toggleAttribute('data-reverso', r);
    if (bRev && textoReverso) { const t = textoReverso[r ? 1 : 0]; if (bRev.textContent !== t) bRev.textContent = t; }
  }
  function marcar(redondo) {
    const nuevo = ((redondo % n) + n) % n;
    if (nuevo === indice) return;
    const primera = indice < 0;
    if (!primera) { giros[indice].o = Math.round(giros[indice].o); lis[indice].removeAttribute('data-reverso'); }   // el que se va vuelve a mirar al frente
    const foco = !primera && lis[indice].contains(document.activeElement);
    indice = nuevo;
    lis.forEach((li, i) => { li.inert = i !== nuevo; li.toggleAttribute('data-delante', i === nuevo); });
    // el que tenía el foco queda inerte: el foco pasa a un control que siga vivo, o las flechas dejarían de oírse
    if (foco) { const a = bSig || bRev || contenedor; if (a === contenedor && !a.hasAttribute('tabindex')) a.tabIndex = -1; a.focus({ preventScroll: true }); }
    marcarReverso();
    if (!primera) alCambiar?.(nuevo);
  }
  const decir = () => { if (estado) estado.textContent = anunciar(lis[((Math.round(pos.o + extra) % n) + n) % n], ((Math.round(pos.o + extra) % n) + n) % n, n); };

  const aEntero = (x) => Math.round(x + extra) - extra;            // que el total (fila + scroll) caiga en un producto
  const mueve = (d) => { if (n < 2 || !vivo) return; pos.o = aEntero(pos.o) + d; decir(); mover(); };
  const ir = (i) => mueve(Math.round(envolver(i - Math.round(pos.o + extra), n)));
  const siguiente = () => mueve(1), anterior = () => mueve(-1);
  const reverso = (si = !alReves(indice)) => {
    if (!vivo) return;
    const g = giros[indice], base = Math.round(g.o);
    if (si !== alReves(indice)) g.o = si ? base + 0.5 : base;
    marcarReverso(); mover();
  };
  // Avance añadido desde fuera (el scroll de la página). Al dejar de llamarse, encaja en el más cercano.
  let encaje = 0;
  const desplazar = (pasos) => {
    if (!vivo || n < 2 || pasos === extra || reducido.matches) return;
    extra = pasos; clearTimeout(encaje);
    encaje = setTimeout(() => { if (!pos.cogido) { pos.o = aEntero(pos.o); mover(); } }, 160);
    if (visible && !raf) { antes = performance.now(); acum = 0; raf = requestAnimationFrame(tic); }
  };

  // --- Gestos ---
  let gesto = null, comidoClic = false;
  const local = (e) => { const r = contenedor.getBoundingClientRect(), o = getComputedStyle(piezas[0]); return { x: e.clientX - r.left - contenedor.clientLeft - parseFloat(o.left), y: e.clientY - r.top - contenedor.clientTop - parseFloat(o.top) }; };
  // ¿sobre qué producto está el puntero? Se calcula: los de los lados están `inert` y no reciben eventos.
  function bajo(e) {
    const q = local(e); let elegido = -1, menor = 9;
    for (let i = 0; i < n; i++) {
      if (piezas[i].style.visibility === 'hidden') continue;
      const p = colocacion(i), r = (-p.a * Math.PI) / 180, dx = q.x - p.x, dy = q.y - p.y;
      const u = (dx * Math.cos(r) - dy * Math.sin(r)) / p.e, w = (dx * Math.sin(r) + dy * Math.cos(r)) / p.e;
      if (Math.abs(u) < A * 0.5 && Math.abs(w) < B * 0.5 && p.l < menor) { menor = p.l; elegido = i; }
    }
    return elegido;
  }
  const esControl = (t) => t.closest?.('a, button, input, select, textarea, label, summary, [data-gama-texto]');
  function alBajar(e) {
    comidoClic = false;
    if (gesto || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || esControl(e.target)) return;
    const i = bajo(e), gira = i === indice && Math.abs(envolver(i - pos.x - extra, n)) < 0.5;
    if (!gira && n < 2) return;
    const m = gira ? giros[i] : pos;
    gesto = { id: e.pointerId, m, gira, i, x0: e.clientX, base: m.x, movido: false, traza: [[e.timeStamp, e.clientX]] };
  }
  function alMover(e) {
    if (gesto && e.pointerId === gesto.id) {
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) return alSoltar(e);      // se soltó fuera (menú contextual, otra ventana)
      const dx = e.clientX - gesto.x0;
      if (!gesto.movido) {
        if (Math.abs(dx) < 6) return;
        gesto.movido = true; gesto.x0 = e.clientX; gesto.base = gesto.m.x;       // sin salto al pasar el umbral
        gesto.m.cogido = true; gesto.m.v = 0;
        contenedor.setPointerCapture?.(gesto.id);
        contenedor.dataset.gesto = gesto.gira ? 'gira' : 'desliza';
        if (gesto.gira) encima.o = 0;
      }
      gesto.traza.push([e.timeStamp, e.clientX]);
      while (gesto.traza.length > 2 && e.timeStamp - gesto.traza[0][0] > 90) gesto.traza.shift();
      const d = e.clientX - gesto.x0;
      gesto.m.x = gesto.gira ? gesto.base + d / (A * sensibilidad) : gesto.base - d / paso;
      gesto.m.o = gesto.m.x;
      if (gesto.gira) marcarReverso();
      if (raf) return;
      if (reducido.matches) pintar(); else { antes = performance.now(); acum = 0; raf = requestAnimationFrame(tic); }
      return;
    }
    if (e.pointerType !== 'mouse' || !ratonFino.matches || reducido.matches) return;
    const r = contenedor.getBoundingClientRect(), i = esControl(e.target) ? -1 : bajo(e);
    px.o = limitar(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); py.o = limitar(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    const sobre = i === indice; encima.o = sobre ? 1 : 0;
    if (sobre) { const q = local(e); lx.o = limitar(q.x / (A * 0.5), -1, 1); ly.o = limitar(q.y / (B * 0.5), -1, 1); }
    const zona = sobre ? 'delante' : i >= 0 ? 'lado' : '';
    if (contenedor.dataset.zona !== zona) contenedor.dataset.zona = zona;
    mover();
  }
  function alSoltar(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto; gesto = null; delete contenedor.dataset.gesto;
    if (!g.movido) return;
    comidoClic = e.type === 'pointerup'; g.m.cogido = false;
    const [t0, x0] = g.traza[0], [t1, x1] = g.traza[g.traza.length - 1];
    // si se paró antes de soltar no hay lanzamiento
    const vel = e.type === 'pointerup' && e.timeStamp - t1 < 70 && t1 > t0 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;   // px/s
    if (g.gira) {
      const v = vel / (A * sensibilidad);
      g.m.v = limitar(v, -5, 5); g.m.o = Math.round((g.m.x + g.m.v * 0.16) * paradas) / paradas;
      if (g.i === indice) marcarReverso(); else g.m.o = Math.round(g.m.o);
    } else {
      const v = -vel / paso;
      g.m.v = limitar(v, -14, 14); g.m.o = aEntero(g.m.x + limitar(g.m.v * 0.2, -2.4, 2.4));
      decir();
    }
    mover();
  }
  function alClic(e) {
    if (e.detail === 0) { comidoClic = false; return; }                          // Enter o espacio en un botón: nunca es resto de un arrastre
    if (comidoClic) { comidoClic = false; e.preventDefault(); e.stopPropagation(); return; }
    if (esControl(e.target)) return;
    const i = bajo(e); if (i >= 0 && i !== indice) ir(i);
  }
  let finRueda = 0;
  function alRodar(e) {
    // solo el gesto lateral (trackpad, Mayús + rueda). El vertical es de la página.
    if (n < 2 || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    pos.o += (e.deltaX * (e.deltaMode === 1 ? 16 : 1)) / paso; mover();
    clearTimeout(finRueda); finRueda = setTimeout(() => { pos.o = aEntero(pos.o); decir(); mover(); }, 140);
  }
  function alTecla(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, select, textarea')) return;
    const f = { ArrowRight: siguiente, ArrowLeft: anterior, Home: () => ir(0), End: () => ir(n - 1) }[e.key];
    if (f) { e.preventDefault(); f(); } else if (e.key === 'Escape' && alReves(indice)) reverso(false);
  }
  const alSalir = () => { px.o = py.o = encima.o = 0; delete contenedor.dataset.zona; mover(); };
  const noArrastrar = (e) => { if (!esControl(e.target)) e.preventDefault(); };
  const alReverso = () => reverso();
  const alReducido = () => { px.o = py.o = encima.o = 0; extra = 0; pos.o = Math.round(pos.o); mover(); };
  const oye = [
    [contenedor, 'pointerdown', alBajar], [contenedor, 'pointermove', alMover], [window, 'pointerup', alSoltar], [window, 'pointercancel', alSoltar],
    [contenedor, 'pointerleave', alSalir], [contenedor, 'click', alClic, true], [contenedor, 'wheel', alRodar, { passive: false }],
    [contenedor, 'keydown', alTecla], [contenedor, 'dragstart', noArrastrar], [reducido, 'change', alReducido],
    [bAnt, 'click', anterior], [bSig, 'click', siguiente], [bRev, 'click', alReverso],
  ].filter(([t]) => t);
  for (const [t, ev, f, o] of oye) t.addEventListener(ev, f, o);

  // --- Arranque ---
  contenedor.dataset.gamaActiva = '';
  contenedor.style.touchAction = 'pan-y pinch-zoom';
  if (getComputedStyle(contenedor).position === 'static') contenedor.style.position = 'relative';
  for (const p of piezas) Object.assign(p.style, { position: 'absolute', left: 'var(--gama-x, 50%)', top: 'var(--gama-y, 50%)', userSelect: 'none', webkitUserSelect: 'none' });
  for (const [i, l] of lejos.entries()) if (l) { l.setAttribute('aria-hidden', 'true'); if (getComputedStyle(piezas[i]).position) Object.assign(l.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' }); }
  if (n < 2) for (const b of [bAnt, bSig]) if (b) b.hidden = true;
  const tamano = new ResizeObserver(() => { medir(); if (!raf) pintar(); });
  tamano.observe(contenedor); tamano.observe(piezas[0]);
  const vista = new IntersectionObserver((vs) => { visible = vs[vs.length - 1].isIntersecting; if (visible) mover(); });
  vista.observe(contenedor);
  medir(); pintar(); mover();

  return {
    ir, siguiente, anterior, reverso, desplazar,
    total: n,
    get indice() { return indice; },
    get vueltas() { return giros[indice].x; },
    get posicion() { return pos.x + extra; },
    get enMarcha() { return raf !== 0; },
    /** El centro de un producto respecto al centro de la fila, su escala y su ángulo (para colgarle algo o para probar). */
    donde: (i) => colocacion(i),
    destruir() {
      vivo = false; cancelAnimationFrame(raf); raf = 0; clearTimeout(encaje); clearTimeout(finRueda);
      tamano.disconnect(); vista.disconnect();
      for (const [t, ev, f, o] of oye) t.removeEventListener(ev, f, o);
      tocados.forEach((e, i) => (estilos[i] === null ? e.removeAttribute('style') : e.setAttribute('style', estilos[i])));
      for (const li of lis) { li.inert = false; li.removeAttribute('data-delante'); li.removeAttribute('data-reverso'); }
      for (const k of ['gamaActiva', 'gesto', 'zona']) delete contenedor.dataset[k];
      if (bRev) bRev.textContent = textoOriginal;
      for (const b of [bAnt, bSig]) if (b) b.hidden = false;
    },
  };
}
