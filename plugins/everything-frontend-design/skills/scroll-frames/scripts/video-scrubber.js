// video-scrubber.js: avanza un <video> según un progreso 0..1 (modo vídeo del scroll-scrubbing).
// Sin dependencias. Pensado para el MP4 "para buscar" que genera extraer-frames.mjs --video-scrub
// (GOP denso: un fotograma clave cada 4-8, así cada salto es barato).
// Ideas adaptadas de nateherkai/scroll-craft (MIT): carga como blob, lerp hacia el objetivo, no encadenar seeks,
// cebar el decodificador en iOS con play()+pause().
//
//   import { crearVideoScrubber } from './video-scrubber.js';
//   const m = await (await fetch('/frames/x/manifest.json')).json();
//   const vs = await crearVideoScrubber({ video, src: '/frames/x/scrub-escritorio.mp4', srcMovil: '/frames/x/scrub-movil.mp4',
//     fps: m.videoScrub.fps, densidad: m.videoScrub.densidad,          // tramos con fotogramas intercalados (si los hay)
//     tramos: [[0, 0], [0.2, 1.2], [0.35, 1.5], [0.6, 4.8], [1, 6]],  // opcional: velocidad deliberada (progreso, segundo de la toma)
//     cierre: { desde: 0.94, zoom: 0.02, capa: document.querySelector('.relevo') } });
//   ScrollTrigger.create({ ..., onUpdate: s => vs.progreso(s.progress) });
//   if (!vs.ok) → enseña el póster (iOS en ahorro de batería bloquea el vídeo)
//
// Tiempos: todo se piensa en segundos de la TOMA (el plano tal como se rodó o se generó). Si el MP4 lleva fotogramas
// intercalados en los tramos lentos (densidad), el fichero dura más que la toma; el motor convierte solo al buscar.

/** Curva monótona por tramos: [[progreso, segundo], ...] → función p → segundo, sin esquinas entre tramos.
 *  Hermite cúbico con las tangentes limitadas (Fritsch-Carlson): nunca da marcha atrás ni se pasa de un punto,
 *  y donde dos tramos cambian de velocidad la cámara frena o acelera en vez de pegar un salto de velocidad. */
export function crearCurvaTramos(tramos) {
  if (!Array.isArray(tramos) || tramos.length < 2) throw new Error('tramos: hacen falta al menos dos puntos [progreso, segundo]');
  const x = tramos.map((t) => t[0]);
  const y = tramos.map((t) => t[1]);
  const n = x.length;
  for (let i = 1; i < n; i++) {
    if (!(x[i] > x[i - 1])) throw new Error(`tramos: el progreso tiene que crecer (punto ${i}: ${x[i]})`);
    if (y[i] < y[i - 1]) throw new Error(`tramos: el segundo no puede ir hacia atrás (punto ${i}: ${y[i]})`);
  }
  const d = []; // pendiente de cada tramo
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  const curva = (p) => {
    if (p <= x[0]) return y[0];
    if (p >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (p > x[i + 1]) i++;
    const h = x[i + 1] - x[i];
    const t = (p - x[i]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
  curva.fin = y[n - 1];
  return curva;
}

/** Fotogramas intercalados: [{ desde, hasta, factor }] en segundos de la toma (manifest.videoScrub.densidad).
 *  Devuelve las dos conversiones entre segundo de la toma y fotograma (decimal) del fichero. */
export function crearMapaDensidad(densidad = [], fps = 30) {
  const zonas = [...(densidad || [])].sort((a, b) => a.desde - b.desde);
  const aFichero = (t) => {
    let f = t * fps;
    for (const z of zonas) f += Math.min(Math.max(t - z.desde, 0), z.hasta - z.desde) * fps * (z.factor - 1);
    return f;
  };
  const aToma = (f) => {
    // inversa a trozos: recorre las zonas acumulando lo que añade cada una
    let extra = 0;
    for (const z of zonas) {
      const ini = z.desde * fps + extra;                       // fotograma de fichero donde empieza la zona
      const largo = (z.hasta - z.desde) * fps * z.factor;      // fotogramas de fichero que ocupa
      if (f < ini) break;
      if (f <= ini + largo) return z.desde + (f - ini) / (fps * z.factor);
      extra += (z.hasta - z.desde) * fps * (z.factor - 1);
    }
    return (f - extra) / fps;
  };
  return { aFichero, aToma };
}

/** Punto del vídeo (x, y en 0..1 del fotograma) → píxeles de la caja con object-fit: cover. */
export function puntoCover({ anchoCaja, altoCaja, anchoVideo, altoVideo }, x, y) {
  const escala = Math.max(anchoCaja / anchoVideo, altoCaja / altoVideo);
  const w = anchoVideo * escala, h = altoVideo * escala;
  return { x: (anchoCaja - w) / 2 + x * w, y: (altoCaja - h) / 2 + y * h, escala };
}

const suave = (t) => t * t * (3 - 2 * t);
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

export async function crearVideoScrubber({
  video,
  src,
  srcMovil = null,
  fps = 30,            // fps del MP4 (extraer-frames.mjs lo deja en manifest.videoScrub.fps)
  suavizado = 0.18,    // 0..1: fracción del camino que avanza en 1/60 s (1 = sin suavizado); no depende del refresco
  tramos = null,       // [[progreso, segundo de la toma], ...]: velocidad deliberada (lenta con texto, rápida entre medias)
  densidad = null,     // manifest.videoScrub.densidad: zonas con fotogramas intercalados
  densidadMovil,       // si el MP4 móvil se hizo con otras zonas (por defecto, las mismas)
  margenFinal = 3,     // fotogramas que nunca se piden al final: buscar el último dispara `ended` y hay navegadores que enseñan el primero
  cierre = null,       // { desde: 0.94, zoom: 0.02, subir: 4, capa: elemento que funde al color de la sección siguiente }
  alTiempo = null,     // (segundo de la toma, ya suavizado) en cada paso: textos pegados al vídeo, mezcla del sonido…
} = {}) {
  const movil = matchMedia('(max-width: 767px)').matches;
  const url = movil && srcMovil ? srcMovil : src;
  const mapa = crearMapaDensidad(movil && densidadMovil !== undefined ? densidadMovil : densidad, fps);
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute('muted', '');
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.preload = 'auto';

  // Blob: el seek no depende de que el servidor acepte peticiones Range.
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`video-scrubber: ${resp.status} al cargar ${url}`);
  const blob = await resp.blob();
  const objUrl = URL.createObjectURL(blob);
  video.src = objUrl;
  try {
    await new Promise((ok, mal) => {
      const listo = () => { video.removeEventListener('error', fallo); ok(); };
      const fallo = () => { video.removeEventListener('loadedmetadata', listo); mal(new Error('video-scrubber: no se pudo cargar el vídeo')); };
      video.addEventListener('loadedmetadata', listo, { once: true });
      video.addEventListener('error', fallo, { once: true });
    });
  } catch (e) {
    // sin esto, el blob se queda en memoria y el vídeo apuntando a él
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objUrl);
    throw e;
  }

  let ok = true;
  let destruido = false;
  let reintento = null;
  // Cebar el decodificador (iOS no pinta frames con seek hasta que se ha reproducido algo).
  const cebar = async () => {
    try { await video.play(); video.pause(); return true; } catch { return false; }
  };
  const quitarReintento = () => {
    if (!reintento) return;
    removeEventListener('pointerdown', reintento);
    removeEventListener('touchstart', reintento);
    reintento = null;
  };
  if (!(await cebar())) {
    // Ahorro de batería o autoplay bloqueado: reintenta con el primer gesto; mientras, el llamador muestra el póster.
    ok = false;
    reintento = async () => {
      if (destruido) return;
      const cebado = await cebar();
      if (destruido) return; // se desmontó mientras esperaba al play()
      if (cebado) { quitarReintento(); ok = true; api.ok = true; api.alRecuperar?.(); }
    };
    addEventListener('pointerdown', reintento, { passive: true });
    addEventListener('touchstart', reintento, { passive: true });
  }

  const duracion = video.duration;
  // Se trabaja en fotogramas, no en segundos. No se compara con video.currentTime para decidir si buscar: el
  // navegador lo ajusta al fotograma y nunca coincide con lo pedido (bucle infinito de seeks). Se guarda el índice
  // pedido y se busca al centro del fotograma, (i + 0.5) / fps, con un solo seek en curso.
  const ultimo = Math.max(0, Math.floor(duracion * fps) - 1);
  const limite = Math.max(0, ultimo - Math.max(0, Math.round(margenFinal))); // último fotograma que se pide
  const tLimite = mapa.aToma(limite);                                         // y su segundo de la toma
  const curva = tramos ? crearCurvaTramos(tramos) : null;
  if (curva && curva.fin > tLimite + 1e-6)
    console.warn(`video-scrubber: el último tramo pide ${curva.fin.toFixed(2)} s y el vídeo se para en ${tLimite.toFixed(2)} s (margen final de ${margenFinal} fotogramas): se recorta`);
  const tiempoDe = (p) => limitar(curva ? curva(p) : p * tLimite, 0, tLimite);

  let objetivo = 0;   // segundo de la toma al que va el scroll
  let actual = 0;     // segundo de la toma suavizado
  let pedido = -1;    // último fotograma (entero, del fichero) pedido al vídeo
  let raf = 0;
  let desde = 0;
  let antes = 0;
  let primero = true;
  const umbral = 0.25 / fps;

  // copia propia del cierre: no se toca el objeto del llamador
  const fin = cierre && {
    desde: Math.min(0.999, cierre.desde ?? 0.94),
    zoom: Math.min(0.025, Math.max(0, cierre.zoom ?? 0.02)), // más de un 2,5 % ya se nota como zoom de la web, no de la cámara
    subir: cierre.subir ?? 4,
    capa: cierre.capa ?? null,
  };
  const origenAntes = video.style.transformOrigin;
  if (fin && !origenAntes) video.style.transformOrigin = cierre.origen ?? '50% 46%';
  let ultimoCierre = -1;
  function pintarCierre(p) {
    const h = suave(limitar((p - fin.desde) / (1 - fin.desde), 0, 1));
    if (Math.abs(h - ultimoCierre) < 1e-4) return;
    ultimoCierre = h;
    video.style.transform = h ? `translate3d(0, ${(-fin.subir * h).toFixed(2)}px, 0) scale(${(1 + fin.zoom * h).toFixed(5)})` : '';
    if (fin.capa) fin.capa.style.opacity = h.toFixed(4);
  }

  function paso(ahora) {
    raf = 0;
    if (destruido) return;
    const dt = Math.min(64, antes ? ahora - antes : 16.7);
    antes = ahora;
    if (primero) { actual = objetivo; primero = false; }
    else actual += (objetivo - actual) * (1 - Math.pow(1 - suavizado, dt / 16.7));
    if (Math.abs(objetivo - actual) < umbral) actual = objetivo;
    alTiempo?.(actual);
    const idx = limitar(Math.round(mapa.aFichero(actual)), 0, limite);
    // Un seek a la vez: si el anterior sigue en curso, esperamos (salvo atasco > 700 ms).
    const atascado = video.seeking && performance.now() - desde > 700;
    if (idx !== pedido && (!video.seeking || atascado)) {
      pedido = idx;
      desde = performance.now();
      video.currentTime = (idx + 0.5) / fps;
    }
    if (actual !== objetivo || video.seeking || idx !== pedido) raf = requestAnimationFrame(paso);
    else antes = 0;
  }

  const api = {
    ok,
    duracion,
    fotogramas: ultimo + 1,
    limite,                 // último fotograma que se llega a pedir (fotogramas - 1 - margenFinal)
    toma: tLimite,          // segundo de la toma donde se para el scroll
    alRecuperar: null,
    progreso(p) {
      if (destruido) return;
      p = limitar(p, 0, 1);
      objetivo = tiempoDe(p);
      if (fin) pintarCierre(p); // del progreso sin suavizar: en un tirón rápido el fundido no se queda atrás
      if (!raf) raf = requestAnimationFrame(paso);
    },
    estado() {
      return { objetivo, actual, pedido, fotograma: mapa.aFichero(actual) };
    },
    destruir() {
      destruido = true;
      quitarReintento();
      if (raf) cancelAnimationFrame(raf);
      if (fin) {
        video.style.transform = '';
        video.style.transformOrigin = origenAntes;
        if (fin.capa) fin.capa.style.opacity = '';
      }
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objUrl);
    },
  };
  return api;
}
