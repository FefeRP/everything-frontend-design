// sonido-ambiente.js: sonido ambiente opcional con Web Audio para una sección con vídeo. Sin dependencias.
// Apagado por defecto: nada se descarga ni suena hasta que la persona pulsa el botón (aria-pressed).
// Se calla solo fuera de vista y con la pestaña oculta, y su volumen y su filtro se pueden atar al tiempo del vídeo.
//
//   <button class="sonido" type="button" aria-pressed="false">Sonido</button>
//   const son = crearSonidoAmbiente({ boton, seccion, src: '/audio/viento.mp3' });  // sin src: viento generado (ruido filtrado)
//   // con el vídeo: crearVideoScrubber({ ..., alTiempo: (t) => son.mezcla({ volumen: t < 4 ? 1 : 0.5, apagado: t > 5 ? 0.7 : 0 }) })
//
// Licencia del audio: usa un fichero propio o con licencia libre y ponlo en los créditos; el generado no lleva licencia.

export function crearSonidoAmbiente({
  boton,
  seccion = null,       // fuera de vista se calla
  src = null,           // bucle de audio; sin él, viento generado
  volumen = 0.5,        // volumen máximo
  textoOn = null,       // etiquetas que cambian: entonces el botón NO lleva aria-pressed (el estado se diría dos veces)
  textoOff = null,
} = {}) {
  let ctx = null, maestro = null, mezclaG = null, filtro = null, fuente = null;
  let encendido = false, enVista = true, cargando = null, dormir = 0, destruido = false;
  let mezclaVol = 1, mezclaApagado = 0;
  const conTextos = Boolean(textoOn && textoOff);

  const ponerBoton = () => {
    if (conTextos) { boton.removeAttribute('aria-pressed'); boton.textContent = encendido ? textoOn : textoOff; }
    else boton.setAttribute('aria-pressed', String(encendido));
  };
  ponerBoton();

  function viento(c) {
    // 6 s de ruido marrón (más grave que el blanco), con los extremos fundidos para que el bucle no haga clic
    const largo = c.sampleRate * 6;
    const buf = c.createBuffer(2, largo, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let ultimo = 0;
      for (let i = 0; i < largo; i++) {
        ultimo = (ultimo + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = ultimo * 3.5;
      }
      const f = c.sampleRate * 0.5;
      for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[largo - 1 - i] *= k; }
    }
    return buf;
  }

  async function montar() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    maestro = ctx.createGain(); maestro.gain.value = 0;
    mezclaG = ctx.createGain(); mezclaG.gain.value = mezclaVol;
    filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.Q.value = 0.4; filtro.frequency.value = 18000 * Math.pow(700 / 18000, mezclaApagado);
    let buf;
    if (src) {
      const r = await fetch(src);
      if (!r.ok) throw new Error(`sonido-ambiente: ${r.status} al cargar ${src}`);
      buf = await ctx.decodeAudioData(await r.arrayBuffer());
    } else buf = viento(ctx);
    if (destruido) return; // se desmontó mientras cargaba
    fuente = ctx.createBufferSource();
    fuente.buffer = buf; fuente.loop = true;
    fuente.connect(filtro).connect(mezclaG).connect(maestro).connect(ctx.destination);
    fuente.start(0, Math.random() * buf.duration); // cada visita empieza en otro punto del bucle
  }

  function aplicar() {
    if (!ctx) return;
    const suena = encendido && enVista && !document.hidden;
    clearTimeout(dormir);
    if (suena && ctx.state === 'suspended') ctx.resume();
    maestro.gain.setTargetAtTime(suena ? volumen : 0, ctx.currentTime, suena ? 0.6 : 0.15); // entra despacio, se va rápido
    if (!suena) dormir = setTimeout(() => ctx?.state === 'running' && ctx.suspend(), 1200);  // callado, el contexto no gasta
  }

  async function alternar() {
    encendido = !encendido;
    ponerBoton();
    if (encendido && !ctx) {
      boton.setAttribute('aria-busy', 'true');
      cargando ??= montar().catch((e) => {
        if (destruido) return;
        console.warn(e);
        ctx?.close().catch(() => {}); // si no, cada intento deja un contexto de audio abierto
        ctx = null;
        encendido = false;
        ponerBoton();
        boton.dataset.error = 'sin-sonido'; // para enseñarlo en la página (el botón vuelve a apagado)
      });
      await cargando;
      cargando = null;
      boton.removeAttribute('aria-busy');
    }
    if (!destruido) aplicar();
  }

  const alVer = () => aplicar();
  boton.addEventListener('click', alternar);
  document.addEventListener('visibilitychange', alVer);
  let io = null;
  if (seccion) {
    io = new IntersectionObserver((entradas) => { enVista = entradas.at(-1).isIntersecting; aplicar(); }); // la última manda
    io.observe(seccion);
  }

  return {
    get encendido() { return encendido; },
    get estado() { return ctx ? ctx.state : 'sin-montar'; },
    /** volumen 0..1 de la mezcla y `apagado` 0..1 (0 = abierto, 1 = como detrás de un cristal) */
    mezcla({ volumen: v = mezclaVol, apagado = mezclaApagado } = {}) {
      if (v === mezclaVol && apagado === mezclaApagado) return; // se llama en cada paso del vídeo: solo cuando cambia
      mezclaVol = v; mezclaApagado = apagado;
      if (!ctx || !maestro) return; // al montar se toman los últimos valores
      if (ctx.state !== 'running') { mezclaG.gain.value = v; filtro.frequency.value = 18000 * Math.pow(700 / 18000, apagado); return; }
      mezclaG.gain.setTargetAtTime(v, ctx.currentTime, 0.35);
      // corte del paso bajo en escala exponencial (el oído oye octavas, no hercios): 18 kHz abierto, 700 Hz apagado
      filtro.frequency.setTargetAtTime(18000 * Math.pow(700 / 18000, apagado), ctx.currentTime, 0.35);
    },
    destruir() {
      destruido = true;
      encendido = false;
      ponerBoton();
      boton.removeAttribute('aria-busy');
      boton.removeEventListener('click', alternar);
      document.removeEventListener('visibilitychange', alVer);
      io?.disconnect();
      clearTimeout(dormir);
      try { fuente?.stop(); } catch {}
      ctx?.close();
      ctx = null;
    },
  };
}
