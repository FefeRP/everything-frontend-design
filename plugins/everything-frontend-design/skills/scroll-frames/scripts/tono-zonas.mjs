#!/usr/bin/env node
// tono-zonas.mjs: mide, una sola vez y antes de publicar, el fondo que tiene cada texto encima del vídeo y dice si va
// en tinta (fondo claro) o en blanco cálido (fondo oscuro), con su contraste en el peor fotograma de su tramo.
// Así la página no lee píxeles en directo y el color del texto es una decisión fija y comprobada.
// Sin dependencias: Node >= 18 y ffmpeg (en PATH o en la variable FFMPEG).
//
//   node tono-zonas.mjs <video> --zona "nombre:x,y,ancho,alto@desde-hasta" [--zona …] [--tinta #1b1916] [--blanco #f6f0e6] [--json]
//
// x, y, ancho y alto en fracciones del fotograma (0..1), los mismos --x/--y que lleva el texto en la página.
// desde-hasta en segundos del vídeo que se pasa (la toma). Mira 8 fotogramas repartidos por el tramo.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const argv = process.argv.slice(2);
const conValor = new Set(['--zona', '--tinta', '--blanco']); // --json no lleva valor
const video = argv.find((a, i) => !a.startsWith('--') && !conValor.has(argv[i - 1]));
const valores = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
const uno = (k, d) => valores(k)[0] ?? d;
if (!video || !existsSync(video) || !valores('--zona').length) {
  console.error('Uso: node tono-zonas.mjs <video> --zona "nombre:x,y,ancho,alto@desde-hasta" [--zona …] [--tinta #hex] [--blanco #hex] [--json]');
  process.exit(2);
}
const FF = process.env.FFMPEG || 'ffmpeg';

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const TINTA = uno('--tinta', '#1b1916');
const BLANCO = uno('--blanco', '#f6f0e6');
const lT = lum(hex(TINTA)), lB = lum(hex(BLANCO));

function luminancias(t, [x, y, w, h]) {
  const vf = `crop=iw*${w}:ih*${h}:iw*${x}:ih*${y},scale=48:-1,format=rgb24`;
  const r = spawnSync(FF, ['-v', 'error', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', vf, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 });
  if (r.status !== 0 || !r.stdout.length) throw new Error(`ffmpeg no pudo leer ${t}s: ${r.stderr}`);
  const l = [];
  for (let i = 0; i < r.stdout.length; i += 3) l.push(lum([r.stdout[i], r.stdout[i + 1], r.stdout[i + 2]]));
  return l.sort((a, b) => a - b);
}

const resultados = valores('--zona').map((z) => {
  const m = /^([^:]+):([\d.]+),([\d.]+),([\d.]+),([\d.]+)@([\d.]+)-([\d.]+)$/.exec(z.replace(/\s/g, ''));
  if (!m) throw new Error(`--zona no válida: "${z}" (nombre:x,y,ancho,alto@desde-hasta)`);
  const caja = m.slice(2, 6).map(Number);
  const [desde, hasta] = [Number(m[6]), Number(m[7])];
  let claro = 0, oscuro = 1, mediana = 0;
  const N = 8;
  for (let k = 0; k < N; k++) {
    const l = luminancias(desde + ((hasta - desde) * (k + 0.5)) / N, caja);
    // percentiles 5 y 95: un píxel suelto no decide, una franja sí
    oscuro = Math.min(oscuro, l[Math.floor(l.length * 0.05)]);
    claro = Math.max(claro, l[Math.floor(l.length * 0.95)]);
    mediana += l[Math.floor(l.length / 2)] / N;
  }
  // el color que mejor contraste da en el peor caso de su tramo
  const cTinta = Math.min(contraste(lT, oscuro), contraste(lT, claro));
  const cBlanco = Math.min(contraste(lB, oscuro), contraste(lB, claro));
  const tinta = cTinta >= cBlanco;
  const peor = tinta ? cTinta : cBlanco;
  return {
    nombre: m[1], desde, hasta, mediana: Number(mediana.toFixed(3)), claro: Number(claro.toFixed(3)), oscuro: Number(oscuro.toFixed(3)),
    tono: tinta ? 'claro' : 'oscuro', color: tinta ? TINTA : BLANCO, contraste: Number(peor.toFixed(2)),
    veredicto: peor >= 4.5 ? 'AA' : peor >= 3 ? 'AA solo texto grande (≥ 24 px, o 19 px en negrita)' : 'NO: busca una zona más lisa o pon un velo solo detrás del texto',
  };
});

if (argv.includes('--json')) console.log(JSON.stringify(resultados, null, 2));
else for (const r of resultados)
  console.log(`${r.nombre.padEnd(12)} fondo ${r.tono.padEnd(6)} → data-tono="${r.tono}" (${r.color}) · contraste en el peor fotograma ${r.contraste}:1 · ${r.veredicto}`);
process.exitCode = resultados.some((r) => r.contraste < 3) ? 1 : 0; // sin exit(): en una tubería no se corta la salida
