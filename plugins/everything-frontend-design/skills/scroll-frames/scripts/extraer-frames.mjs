#!/usr/bin/env node
// Convierte un vídeo en una secuencia de frames lista para scroll-scrubbing.
// Sin dependencias: solo Node >= 18 y ffmpeg/ffprobe (en PATH, en FFMPEG/FFPROBE o junto a este script).
//
// Uso:
//   node extraer-frames.mjs <video> <carpeta-salida> [opciones]
//
// Opciones:
//   --frames N          frames totales aproximados (por defecto 120). Alternativa: --fps N
//                       Siempre se toma 1 de cada k fotogramas del vídeo (k entero): el intervalo es idéntico entre todos
//                       los frames y el scroll no da tirones. Por eso el total real puede no ser exactamente N.
//   --paso K            fija k a mano (1 = todos los fotogramas del tramo)
//   --inicio S --fin S  recorta el vídeo (segundos)
//   --ancho N           ancho escritorio (por defecto 1600; nunca escala hacia arriba)
//   --ancho-movil N     ancho móvil (por defecto 900; 0 = sin variante móvil)
//   --recorte-movil R   "centro" (recorta a 9:16 desde el centro) | "no" (escala el encuadre entero). Por defecto centro
//                       si el vídeo es horizontal; "x=0.6" desplaza el centro del recorte (0 = izquierda, 1 = derecha)
//   --formato F         webp (por defecto) | avif | ambos
//   --calidad Q         calidad WebP 0-100 (por defecto 72). AVIF usa --crf (por defecto 34)
//   --video-scrub       además genera un MP4 "para buscar" (GOP denso) por si se prefiere <video> + currentTime
//   --lentos Z          (con --video-scrub) fotogramas intercalados SOLO en los tramos lentos del scroll, para que no salten:
//                       "1.2-2.0:3,4.1-4.6:4" = de 1,2 a 2,0 s de la toma, 3 fotogramas por cada uno (sin ":k", 3).
//                       Los segundos son de la toma ya recortada (desde --inicio). Quedan en manifest.videoScrub.densidad.
//   --intercalar M      cómo se inventan: mci (por defecto, compensación de movimiento: lenta pero limpia) | mezcla (fundido)
//
// Salida:
//   <salida>/escritorio/0001.webp ... , <salida>/movil/0001.webp ...
//   <salida>/poster-escritorio.webp, <salida>/poster-movil.webp  (primer frame, para LCP y reduced-motion)
//   <salida>/manifest.json  (lo lee frame-scrubber.js)
//   con --video-scrub: scrub-escritorio.mp4, scrub-movil.mp4 y final-escritorio.webp / final-movil.webp (el fotograma
//   donde se para el scroll, por si el final cuenta mejor la historia con menos movimiento)

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, rmSync, copyFileSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const aqui = dirname(fileURLToPath(import.meta.url));

function args(argv) {
  const pos = [];
  const op = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const sig = argv[i + 1];
      if (sig === undefined || sig.startsWith('--')) op[k] = true;
      else { op[k] = sig; i++; }
    } else pos.push(a);
  }
  return { pos, op };
}

function buscarBinario(nombre) {
  const env = process.env[nombre.toUpperCase()];
  if (env && existsSync(env)) return env;
  const exe = process.platform === 'win32' ? `${nombre}.exe` : nombre;
  const local = join(aqui, exe);
  if (existsSync(local)) return local;
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [nombre], { encoding: 'utf8' });
  if (r.status === 0) return r.stdout.split(/\r?\n/)[0].trim();
  const comunes = ['C:\\ffmpeg\\bin', 'C:\\Program Files\\ffmpeg\\bin', '/usr/bin', '/usr/local/bin', '/opt/homebrew/bin'];
  for (const c of comunes) if (existsSync(join(c, exe))) return join(c, exe);
  throw new Error(`No encuentro ${nombre}. Instálalo o pon su ruta en la variable ${nombre.toUpperCase()}.`);
}

function ejecutar(bin, argumentos) {
  return new Promise((ok, mal) => {
    const p = spawn(bin, argumentos, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; if (err.length > 20000) err = err.slice(-20000); });
    p.on('close', (c) => (c === 0 ? ok() : mal(new Error(`${basename(bin)} salió con ${c}:\n${err.slice(-2000)}`))));
  });
}

function sondear(ffprobe, video) {
  const r = spawnSync(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height,r_frame_rate,nb_frames:format=duration', '-of', 'json', video], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffprobe no puede leer el vídeo: ${r.stderr}`);
  const j = JSON.parse(r.stdout);
  const s = j.streams[0];
  const [n, d] = s.r_frame_rate.split('/').map(Number);
  return { ancho: s.width, alto: s.height, fps: n / (d || 1), duracion: Number(j.format.duration) };
}

function pesoCarpeta(dir, ext) {
  return readdirSync(dir).filter((f) => f.endsWith(ext)).reduce((t, f) => t + statSync(join(dir, f)).size, 0);
}

async function enParalelo(tareas, n) {
  let i = 0;
  const trabajadores = Array.from({ length: n }, async () => {
    while (i < tareas.length) { const t = tareas[i++]; await t(); }
  });
  await Promise.all(trabajadores);
}

// "1.2-2.0:3,4.1-4.6:4" → [{ desde, hasta, factor }], con los bordes ajustados a fotogramas enteros de la toma
function leerLentos(texto, tramo, fps) {
  if (!texto) return [];
  if (texto === true) throw new Error('--lentos necesita los tramos, p. ej. "1.2-2.0:3,4.1-4.6:4"');
  const zonas = String(texto).split(',').map((s) => {
    const m = /^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(?::\s*(\d+))?\s*$/.exec(s);
    if (!m) throw new Error(`--lentos: no entiendo "${s}" (formato desde-hasta:factor, en segundos)`);
    const desde = Math.round(Number(m[1]) * fps + 1e-6) / fps; // +1e-6: que 2.1 * 30 = 62.99… no baje un fotograma
    const hasta = Math.round(Math.min(Number(m[2]), tramo) * fps + 1e-6) / fps;
    const factor = Number(m[3] ?? 3);
    if (!(hasta > desde)) throw new Error(`--lentos: el tramo "${s}" está vacío o fuera del vídeo (${tramo.toFixed(2)} s)`);
    if (!(factor >= 2 && factor <= 6)) throw new Error(`--lentos: factor ${factor} fuera de 2..6 (más de 6 se nota inventado)`);
    return { desde: Number(desde.toFixed(4)), hasta: Number(hasta.toFixed(4)), factor };
  }).sort((a, b) => a.desde - b.desde);
  for (let i = 1; i < zonas.length; i++)
    if (zonas[i].desde < zonas[i - 1].hasta) throw new Error('--lentos: los tramos se pisan');
  return zonas;
}

// Grafo de ffmpeg: corta la toma en trozos; los lentos se estiran ×factor y se rellenan con fotogramas inventados
// (minterpolate a los mismos fps). Los rápidos pasan tal cual. Todo se vuelve a pegar a fps constantes.
function grafoScrub(base, zonas, fps, modo, tramo = Infinity) {
  if (!zonas.length) return { grafo: ['-vf', base], mapa: [] };
  const cortes = [];
  let t = 0;
  for (const z of zonas) {
    if (z.desde > t) cortes.push({ desde: t, hasta: z.desde, factor: 1 });
    cortes.push(z);
    t = z.hasta;
  }
  if (t < tramo - 0.5 / fps) cortes.push({ desde: t, hasta: null, factor: 1 }); // si el último lento llega al final, no hay trozo vacío
  const mi = modo === 'mci' ? 'mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1' : 'mi_mode=blend';
  const partes = [`[0:v]${base},split=${cortes.length}${cortes.map((_, i) => `[e${i}]`).join('')}`];
  cortes.forEach((c, i) => {
    let f;
    if (c.factor > 1) {
      // minterpolate necesita ver fotogramas por delante y se come los últimos de cada trozo (medido: 67 de 70).
      // Se le dan 4 fotogramas reales de más (o copias del último si la toma se acaba) y luego se corta al número exacto:
      // así el trozo dura justo (hasta - desde) · fps · factor fotogramas y el mapa de densidad cuadra.
      const n = Math.round((c.hasta - c.desde) * fps * c.factor);
      f = `trim=start=${c.desde}:end=${(c.hasta + 4 / fps).toFixed(6)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=4,` +
        `setpts=${c.factor}*PTS,minterpolate=fps=${fps}:${mi},trim=end_frame=${n},setpts=PTS-STARTPTS`;
    } else f = `trim=start=${c.desde}${c.hasta === null ? '' : `:end=${c.hasta}`},setpts=PTS-STARTPTS`;
    partes.push(`[e${i}]${f}[s${i}]`);
  });
  partes.push(`${cortes.map((_, i) => `[s${i}]`).join('')}concat=n=${cortes.length}:v=1:a=0,fps=${fps},format=yuv420p[v]`);
  return { grafo: ['-filter_complex', partes.join(';')], mapa: ['-map', '[v]'] };
}

function contarFotogramas(ffprobe, fichero) {
  const r = spawnSync(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets',
    '-of', 'csv=p=0', fichero], { encoding: 'utf8' });
  return Number(r.stdout.trim());
}

async function main() {
  const { pos, op } = args(process.argv.slice(2));
  if (pos.length < 2) {
    console.error('Uso: node extraer-frames.mjs <video> <carpeta-salida> [--frames 120] [--ancho 1600] [--ancho-movil 900] [--formato webp|avif|ambos] [--calidad 72] [--inicio s] [--fin s] [--recorte-movil centro|no|x=0.5] [--video-scrub [--lentos "a-b:3,..."] [--intercalar mci|mezcla]]');
    process.exit(2);
  }
  const video = resolve(pos[0]);
  const salida = resolve(pos[1]);
  if (!existsSync(video)) throw new Error(`No existe ${video}`);
  const ffmpeg = buscarBinario('ffmpeg');
  const ffprobe = buscarBinario('ffprobe');
  const info = sondear(ffprobe, video);

  const inicio = Number(op.inicio ?? 0);
  const fin = Math.min(Number(op.fin ?? info.duracion), info.duracion);
  const tramo = fin - inicio;
  if (!(tramo > 0)) throw new Error('El tramo --inicio/--fin está vacío');

  // Paso entero sobre los fotogramas de origen. Con un fps que no divide al del vídeo (p. ej. 24 de 30),
  // el filtro fps de ffmpeg elige fotogramas a intervalos irregulares (1,1,1,2…) y el scrub da tirones.
  // No inventamos frames: para más de los que tiene el vídeo, interpola antes (ver references).
  const origenEnTramo = Math.max(1, Math.round(tramo * info.fps));
  let paso;
  if (op.paso) paso = Number(op.paso);
  else if (op.fps) paso = info.fps / Number(op.fps);
  else paso = origenEnTramo / Number(op.frames ?? 120);
  paso = Math.max(1, Math.round(paso));
  if (!Number.isFinite(paso)) throw new Error('--paso/--fps/--frames no válidos');
  const fps = info.fps / paso;
  const pedido = op.fps ? Math.round(Number(op.fps) * tramo) : Number(op.frames ?? 120);
  const salen = Math.ceil(origenEnTramo / paso);
  if (!op.paso && Math.abs(salen - pedido) / pedido > 0.1)
    console.log(`Aviso: con paso ${paso} salen unos ${salen} frames en vez de ${pedido} (el paso tiene que ser entero para que el scroll vaya uniforme).`);
  const filtroPaso = paso === 1 ? null : `select='not(mod(n\\,${paso}))',setpts=N/(${fps.toFixed(6)}*TB)`;

  const ancho = Math.min(Number(op.ancho ?? 1600), info.ancho);
  const anchoMovil = Number(op['ancho-movil'] ?? 900);
  const formato = String(op.formato ?? 'webp');
  const calidad = Number(op.calidad ?? 72);
  const crf = Number(op.crf ?? 34);
  const horizontal = info.ancho > info.alto;
  const recorte = String(op['recorte-movil'] ?? (horizontal ? 'centro' : 'no'));

  let recorteX = null; // posición del recorte 9:16 (0..1), para las capas que siguen algo del vídeo
  const recorteFiltro = (() => {
    if (recorte === 'no') return null;
    if (recorte !== 'centro' && !/^x=(0(\.\d+)?|1(\.0+)?)$/.test(recorte))
      throw new Error(`--recorte-movil no válido: "${recorte}" (usa centro, no o x=0..1, p. ej. x=0.3)`);
    const x = recorte.startsWith('x=') ? Number(recorte.slice(2)) : 0.5;
    recorteX = x;
    // 9:16 a partir del alto; si el vídeo ya es más estrecho que 9:16, no recorta
    return `crop='min(iw,ih*9/16)':ih:'(iw-min(iw,ih*9/16))*${x}':0`;
  })();

  mkdirSync(salida, { recursive: true });
  const variantes = [{ nombre: 'escritorio', filtros: [`scale=${ancho}:-2:flags=lanczos`], recorte: null }];
  if (anchoMovil > 0) {
    const f = [];
    if (recorteFiltro) f.push(recorteFiltro);
    f.push(`scale='min(${anchoMovil},iw)':-2:flags=lanczos`);
    // recorte en fracciones del fotograma original (x0, ancho): capa-pantalla.js lo usa para casar las coordenadas
    const anchoRec = recorteFiltro ? Math.min(info.ancho, info.alto * 9 / 16) : info.ancho;
    const rec = recorteFiltro ? { x: Number((((info.ancho - anchoRec) * recorteX) / info.ancho).toFixed(6)), ancho: Number((anchoRec / info.ancho).toFixed(6)) } : null;
    variantes.push({ nombre: 'movil', filtros: f, recorte: rec });
  }
  const formatos = formato === 'ambos' ? ['webp', 'avif'] : [formato];
  const recortarEntrada = ['-ss', String(inicio), '-t', String(tramo)];
  const manifest = {
    version: 1,
    generado: new Date().toISOString(),
    fuente: basename(video),
    frames: 0,
    fps: Number(fps.toFixed(4)),
    paso,                                            // 1 de cada `paso` fotogramas del vídeo original
    inicio,                                          // segundo del vídeo original del frame 1: frame i = inicio + i / fps
    original: { ancho: info.ancho, alto: info.alto }, // tamaño del vídeo de origen (coordenadas de seguir-pantalla.mjs)
    pad: 4,
    formatos,
    variantes: {},
  };

  const hilos = Math.max(1, Math.min(8, os.cpus().length));

  for (const v of variantes) {
    const dir = join(salida, v.nombre);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const vf = [filtroPaso, ...v.filtros, 'format=yuv420p'].filter(Boolean).join(',');

    if (formatos.includes('webp')) {
      await ejecutar(ffmpeg, ['-hide_banner', '-y', ...recortarEntrada, '-i', video, '-vf', vf, '-fps_mode', 'passthrough',
        '-c:v', 'libwebp', '-quality', String(calidad), '-compression_level', '5', '-preset', 'picture',
        '-start_number', '1', join(dir, '%04d.webp')]);
    }
    if (formatos.includes('avif')) {
      // AVIF: primero PNG sin pérdida y luego cada frame con el muxer avif (still-picture)
      const tmp = join(salida, `_png-${v.nombre}`);
      rmSync(tmp, { recursive: true, force: true });
      mkdirSync(tmp, { recursive: true });
      await ejecutar(ffmpeg, ['-hide_banner', '-y', ...recortarEntrada, '-i', video, '-vf', vf.replace(/,?format=yuv420p/, '') || 'null', '-fps_mode', 'passthrough',
        '-start_number', '1', join(tmp, '%04d.png')]);
      const pngs = readdirSync(tmp).filter((f) => f.endsWith('.png')).sort();
      await enParalelo(pngs.map((f) => () => ejecutar(ffmpeg, ['-hide_banner', '-y', '-i', join(tmp, f),
        '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', String(crf), '-cpu-used', '6', '-pix_fmt', 'yuv420p',
        join(dir, f.replace('.png', '.avif'))])), hilos);
      rmSync(tmp, { recursive: true, force: true });
    }

    const ficheros = readdirSync(dir).filter((f) => f.endsWith(`.${formatos[0]}`)).sort();
    if (!ficheros.length) throw new Error(`No se generó ningún frame en ${dir}`);
    const dims = sondear(ffprobe, join(dir, ficheros[0]));
    copyFileSync(join(dir, ficheros[0]), join(salida, `poster-${v.nombre}.${formatos[0]}`));
    // Todas las variantes deben tener los mismos frames: el visor usa un único total para cualquiera.
    if (manifest.frames && manifest.frames !== ficheros.length)
      throw new Error(`${v.nombre} tiene ${ficheros.length} frames y la variante anterior ${manifest.frames}: revisa los filtros`);
    manifest.frames = ficheros.length;
    const bytes = {};
    for (const fmt of formatos) bytes[fmt] = pesoCarpeta(dir, `.${fmt}`);
    manifest.variantes[v.nombre] = {
      ancho: dims.ancho,
      alto: dims.alto,
      ruta: `${v.nombre}/{i}.{ext}`,
      poster: `poster-${v.nombre}.${formatos[0]}`,
      ...(v.recorte ? { recorte: v.recorte } : {}),
      bytes,
    };
    const resumen = formatos.map((fmt) => `${fmt} ${(bytes[fmt] / 1048576).toFixed(1)} MB (${(bytes[fmt] / ficheros.length / 1024).toFixed(0)} KB/frame)`).join(' · ');
    console.log(`${v.nombre}: ${ficheros.length} frames de ${dims.ancho}x${dims.alto} · ${resumen}`);
  }

  if (op['video-scrub']) {
    // MP4 "para buscar": un fotograma clave cada 8 (móvil 4) y sin B-frames (seek barato). Idea de scroll-craft (MIT);
    // medido en Chrome: g8 sin B-frames busca como g4 y pesa un 22 % menos; con B-frames, +6 ms.
    const fpsV = info.fps;
    const zonas = leerLentos(op.lentos, tramo, fpsV);
    const modo = String(op.intercalar ?? 'mci');
    if (!['mci', 'mezcla'].includes(modo)) throw new Error(`--intercalar no válido: "${modo}" (mci o mezcla)`);
    const esperados = Math.round(tramo * fpsV + zonas.reduce((s, z) => s + (z.hasta - z.desde) * fpsV * (z.factor - 1), 0));
    const codificar = async (base, crfV, gop, out) => {
      const { grafo, mapa } = grafoScrub(base, zonas, fpsV, modo, tramo);
      await ejecutar(ffmpeg, ['-hide_banner', '-y', ...recortarEntrada, '-i', video, '-an', ...grafo, ...mapa,
        '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(crfV), '-g', String(gop), '-keyint_min', String(gop),
        '-sc_threshold', '0', '-bf', '0', '-movflags', '+faststart', out]);
      const n = contarFotogramas(ffprobe, out);
      if (zonas.length && Math.abs(n - esperados) > 2)
        console.log(`Aviso: ${basename(out)} tiene ${n} fotogramas y el mapa de densidad espera ${esperados}: el scroll irá desfasado ${n - esperados}`);
      // fotograma donde se para el scroll (el motor deja 3 de margen por defecto): póster final para menos movimiento
      const fin = Math.max(0, n - 1 - 3);
      await ejecutar(ffmpeg, ['-hide_banner', '-y', '-i', out, '-vf', `select='eq(n\\,${fin})'`, '-frames:v', '1',
        '-c:v', 'libwebp', '-quality', String(calidad), out.replace(/scrub-(\w+)\.mp4$/, 'final-$1.webp')]);
      return n;
    };
    const n = await codificar(`scale=${ancho}:-2:flags=lanczos,format=yuv420p`, 20, 8, join(salida, 'scrub-escritorio.mp4'));
    manifest.videoScrub = { escritorio: 'scrub-escritorio.mp4', fps: Number(fpsV.toFixed(4)), fotogramas: n,
      final: { escritorio: 'final-escritorio.webp' } };
    if (zonas.length) manifest.videoScrub.densidad = zonas;
    if (anchoMovil > 0) {
      const fM = [recorteFiltro, `scale='min(${anchoMovil},iw)':-2:flags=lanczos`, 'format=yuv420p'].filter(Boolean).join(',');
      await codificar(fM, 24, 4, join(salida, 'scrub-movil.mp4'));
      manifest.videoScrub.movil = 'scrub-movil.mp4';
      manifest.videoScrub.final.movil = 'final-movil.webp';
    }
    console.log(`video-scrub: generado (${n} fotogramas${zonas.length ? `, ${zonas.length} tramos lentos intercalados (${modo})` : ''})`);
  }

  writeFileSync(join(salida, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`manifest.json listo en ${salida}`);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
