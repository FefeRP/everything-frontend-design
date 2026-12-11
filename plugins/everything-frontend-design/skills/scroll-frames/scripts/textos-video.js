// textos-video.js: ritmo de los textos que van encima de un vídeo ligado al scroll. Sin dependencias.
//
// Reglas que aplica (ver references/patrones-codigo.md, «Textos sobre el vídeo»):
//  - Entran subiendo desde su máscara, línea a línea, con un escalonado corto.
//  - Salen solo con un fundido (no vuelven a la máscara) y 1,5 veces más rápido de lo que entraron.
//  - Cada texto se queda el tiempo de leerlo: si el tramo es corto para sus palabras, avisa (no lo corrige solo).
//
// Maqueta (las líneas, a mano: así el corte de línea es el que se ha decidido, no el que salga):
//   <p class="texto-video" data-entra="0.06" data-sale="0.20" style="--x:.07; --y:.16">
//     <span class="mascara"><span class="linea">El camino sube</span></span>
//     <span class="mascara"><span class="linea">entre pinos.</span></span>
//   </p>
//   const t = crearTextosVideo({ textos: document.querySelectorAll('.texto-video'), pantallas: 6 });
//   // en el mismo onUpdate que el vídeo: t.progreso(p)
//
// `pantallas` es el largo del tramo de scroll en altos de ventana (end: '+=600%' → 6): con él se mide la lectura.

const suave = (t) => t * t * (3 - 2 * t);
const limitar = (v) => Math.min(1, Math.max(0, v));

/** Pantallas de scroll mínimas para leer un texto de `palabras` palabras sin prisa. */
export function lecturaMinima(palabras) {
  return 0.6 + palabras / 12; // ~10 palabras → 1,4 pantallas quieto y entero
}

export function crearTextosVideo({
  textos,
  pantallas,             // largo del tramo en altos de ventana
  entrada = 0.035,       // progreso que tarda en entrar un texto
  escalonado = 0.006,    // progreso entre línea y línea
  avisar = true,
} = {}) {
  if (!(pantallas > 0)) throw new Error('textos-video: falta `pantallas` (largo del tramo en altos de ventana)');
  if (!(entrada > 0)) throw new Error('textos-video: `entrada` tiene que ser mayor que 0');
  const salida = entrada / 1.5;
  const items = [...textos].map((el) => {
    const lineas = [...el.querySelectorAll('.linea')];
    const entra = Number(el.dataset.entra);
    const sale = el.dataset.sale === undefined ? Infinity : Number(el.dataset.sale);
    if (!Number.isFinite(entra)) throw new Error('textos-video: cada texto necesita data-entra');
    if (Number.isNaN(sale) || sale <= entra) throw new Error(`textos-video: data-sale="${el.dataset.sale}" no vale (número mayor que data-entra, o sin data-sale)`);
    const palabras = (el.textContent.trim().match(/\S+/g) || []).length;
    const fin = entra + entrada + escalonado * Math.max(0, lineas.length - 1); // ya está entero
    const quieto = (sale - fin) * pantallas;                                     // pantallas entero y quieto
    return { el, lineas, entra, sale, palabras, quieto, cache: [] };
  });

  const avisos = [];
  for (const it of items) {
    if (it.sale === Infinity) continue;
    const falta = lecturaMinima(it.palabras);
    if (it.quieto < falta)
      avisos.push(`«${it.el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}…»: ${it.palabras} palabras quietas ${it.quieto.toFixed(2)} pantallas; hacen falta ${falta.toFixed(2)} (alarga su tramo o recorta el texto)`);
  }
  if (avisar) for (const a of avisos) console.warn('textos-video:', a);

  const escribir = (it, k, el, prop, valor) => {
    if (it.cache[k] === valor) return;
    it.cache[k] = valor;
    el.style[prop] = valor;
  };

  return {
    avisos,
    progreso(p) {
      for (const it of items) {
        // salida: solo fundido, 1,5 veces más rápida que la entrada
        const s = it.sale === Infinity ? 0 : suave(limitar((p - it.sale) / salida));
        const visible = p >= it.entra && s < 1;
        escribir(it, 'v', it.el, 'visibility', visible ? 'visible' : 'hidden');
        escribir(it, 'o', it.el, 'opacity', (1 - s).toFixed(3));
        it.lineas.forEach((ln, i) => {
          // entrada: cada línea sube desde debajo de su máscara; una vez fuera, ya no vuelve a meterse al salir
          const e = suave(limitar((p - it.entra - escalonado * i) / entrada));
          escribir(it, i, ln, 'transform', e >= 1 ? 'none' : `translate3d(0, ${((1 - e) * 108).toFixed(2)}%, 0)`);
        });
      }
    },
  };
}
