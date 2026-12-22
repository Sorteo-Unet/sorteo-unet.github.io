const ruidos = new WeakMap();
const ruidoDe = (ctx) => {
  if (!ruidos.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const datos = buffer.getChannelData(0);
    let s = 1234567;
    for (let i = 0; i < datos.length; i++) {
      s = (s * 16807) % 2147483647;
      datos[i] = s / 1073741823.5 - 1;
    }
    ruidos.set(ctx, buffer);
  }
  return ruidos.get(ctx);
};

// Si el sonido se activa a mitad de la escena, lo que ya pasó no se programa.
const nota = (ctx, salida, { t, f, hasta = f, dur, vol, tipo = "sine", ataque = 0.004 }) => {
  if (t < ctx.currentTime) return;
  const oscilador = ctx.createOscillator();
  const volumen = ctx.createGain();
  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(f, t);
  if (hasta !== f) oscilador.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  volumen.gain.setValueAtTime(0.0001, t);
  volumen.gain.linearRampToValueAtTime(vol, t + ataque);
  volumen.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  oscilador.connect(volumen).connect(salida);
  oscilador.start(t);
  oscilador.stop(t + dur + 0.02);
};

const soplo = (ctx, salida, { t, dur, vol, desde, hasta = desde, q = 1, tipo = "bandpass", ataque = 0.01, corrimiento = 0 }) => {
  if (t < ctx.currentTime) return;
  const fuente = ctx.createBufferSource();
  const filtro = ctx.createBiquadFilter();
  const volumen = ctx.createGain();
  fuente.buffer = ruidoDe(ctx);
  fuente.loop = true;
  filtro.type = tipo;
  filtro.Q.value = q;
  filtro.frequency.setValueAtTime(desde, t);
  if (hasta !== desde) filtro.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  volumen.gain.setValueAtTime(0.0001, t);
  volumen.gain.linearRampToValueAtTime(vol, t + ataque);
  volumen.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  fuente.connect(filtro).connect(volumen).connect(salida);
  fuente.start(t, corrimiento);
  fuente.stop(t + dur + 0.02);
};

const campana = (ctx, salida, t, f, vol, dur = 1.5) => {
  nota(ctx, salida, { t, f, dur, vol });
  nota(ctx, salida, { t, f: f * 2, dur: dur * 0.7, vol: vol * 0.45 });
  nota(ctx, salida, { t, f: f * 3.01, dur: dur * 0.4, vol: vol * 0.2 });
  nota(ctx, salida, { t, f: f * 5.4, dur: dur * 0.12, vol: vol * 0.16 });
};

const mesa = (ctx) => {
  const entrada = ctx.createGain();
  const compresor = ctx.createDynamicsCompressor();
  const sala = ctx.createConvolver();
  const eco = ctx.createGain();
  const salida = ctx.createGain();
  const largo = Math.floor(ctx.sampleRate * 1.7);
  const impulso = ctx.createBuffer(2, largo, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const datos = impulso.getChannelData(canal);
    let s = 7717 + canal * 991;
    for (let i = 0; i < largo; i++) {
      s = (s * 16807) % 2147483647;
      datos[i] = (s / 1073741823.5 - 1) * (1 - i / largo) ** 3.2;
    }
  }
  sala.buffer = impulso;
  eco.gain.value = 0.16;
  compresor.threshold.value = -16;
  compresor.ratio.value = 5;
  compresor.attack.value = 0.003;
  compresor.release.value = 0.18;
  salida.gain.value = 0.72;
  entrada.connect(compresor);
  entrada.connect(sala).connect(eco).connect(compresor);
  compresor.connect(salida).connect(ctx.destination);
  return { entrada, general: salida };
};

// Dos notas para confirmar que el sonido quedó activado.
export const probar = (ctx) => {
  const { entrada } = mesa(ctx);
  campana(ctx, entrada, ctx.currentTime + 0.05, 783.99, 0.22, 0.7);
  campana(ctx, entrada, ctx.currentTime + 0.17, 1174.66, 0.22, 1);
};

// Programa todo el sonido de una presentación. `t0` es el instante en que empieza la escena.
export const programar = (ctx, { marcas: m, cruces, rapidez, latidos, conteo, azar }, t0) => {
  const { entrada: salida, general } = mesa(ctx);
  const en = (t) => t0 + t;

  [392, 493.88, 587.33].forEach((f, i) => {
    const t = en(m.cuenta + i * 0.9);
    campana(ctx, salida, t, f, 0.26, 0.8);
    nota(ctx, salida, { t, f: 110, hasta: 52, dur: 0.28, vol: 0.5 });
  });
  soplo(ctx, salida, { t: en(m.giro - 1.1), dur: 1.12, vol: 0.2, desde: 260, hasta: 5600, q: 0.8, ataque: 1 });
  campana(ctx, salida, en(m.giro), 783.99, 0.3, 1.2);
  nota(ctx, salida, { t: en(m.giro), f: 150, hasta: 40, dur: 0.7, vol: 0.8 });
  soplo(ctx, salida, { t: en(m.giro), dur: 1.5, vol: 0.3, desde: 6400, hasta: 260, q: 0.7 });

  if (en(m.giro) >= ctx.currentTime) {
    const motor = ctx.createOscillator();
    const filtro = ctx.createBiquadFilter();
    const volumen = ctx.createGain();
    const muestras = Array.from({ length: 160 }, (_, i) => rapidez((i / 159) * (m.silencio - m.giro)));
    motor.type = "sawtooth";
    filtro.type = "lowpass";
    filtro.frequency.value = 520;
    motor.frequency.setValueCurveAtTime(Float32Array.from(muestras, (v) => 48 + v * 150), en(m.giro), m.silencio - m.giro - 0.01);
    volumen.gain.setValueCurveAtTime(Float32Array.from(muestras, (v) => v * 0.09), en(m.giro), m.silencio - m.giro - 0.01);
    motor.connect(filtro).connect(volumen).connect(salida);
    motor.start(en(m.giro));
    motor.stop(en(m.silencio));
  }

  let anterior = -1;
  cruces.forEach(({ t }, i) => {
    const pausa = t - anterior;
    if (pausa < 0.03) return;
    anterior = t;
    const lento = Math.min(1, pausa / 0.45);
    const ultimo = i === cruces.length - 1;
    const cuando = en(m.giro + t);
    nota(ctx, salida, { t: cuando, f: 1500 + lento * 500, hasta: 700, dur: 0.035 + lento * 0.03, vol: 0.09 + lento * 0.2, tipo: "triangle", ataque: 0.001 });
    soplo(ctx, salida, { t: cuando, dur: 0.02 + lento * 0.02, vol: 0.12 + lento * 0.22, desde: 3400, q: 2, ataque: 0.001 });
    if (lento > 0.35) nota(ctx, salida, { t: cuando, f: 230, hasta: 120, dur: 0.1, vol: 0.3 * lento });
    if (ultimo) campana(ctx, salida, cuando, 987.77, 0.12, 0.5);
  });

  latidos.forEach((t, i) => {
    const fuerza = 0.45 + i * 0.09;
    nota(ctx, salida, { t: en(t), f: 74, hasta: 40, dur: 0.2, vol: fuerza });
    nota(ctx, salida, { t: en(t + 0.15), f: 62, hasta: 36, dur: 0.18, vol: fuerza * 0.7 });
  });
  soplo(ctx, salida, { t: en(m.premio - 0.24), dur: 0.25, vol: 0.16, desde: 700, hasta: 4200, q: 0.8, ataque: 0.23 });

  nota(ctx, salida, { t: en(m.premio), f: 150, hasta: 34, dur: 1.2, vol: 1 });
  soplo(ctx, salida, { t: en(m.premio), dur: 0.5, vol: 0.7, desde: 1400, hasta: 90, tipo: "lowpass", q: 0.5, ataque: 0.002 });
  soplo(ctx, salida, { t: en(m.premio), dur: 2.4, vol: 0.2, desde: 5200, tipo: "highpass", q: 0.4, ataque: 0.002 });

  const acordes = [
    [0.02, 130.81, [523.25, 659.25, 783.99, 1046.5, 1318.51]],
    [1.0, 87.31, [698.46, 880, 1046.5, 1396.91]],
    [1.55, 98, [783.99, 987.77, 1174.66, 1567.98]],
    [2.1, 65.41, [1046.5, 1318.51, 1567.98, 2093, 2637.02]],
  ];
  acordes.forEach(([t, bajo, notas], k) => {
    const cuando = en(m.premio + t);
    const largo = k === 3 ? 3.4 : 1.1;
    nota(ctx, salida, { t: cuando, f: bajo, dur: largo, vol: 0.4, tipo: "triangle", ataque: 0.01 });
    notas.forEach((f, i) => {
      campana(ctx, salida, cuando + i * 0.055, f, 0.15, largo);
      nota(ctx, salida, { t: cuando, f: f / 2, dur: largo, vol: 0.05, tipo: "sawtooth", ataque: 0.05 });
    });
  });

  conteo.forEach((t, i) => nota(ctx, salida, { t: en(t), f: 1174.66 * 2 ** (i / conteo.length), dur: 0.06, vol: 0.09, tipo: "triangle", ataque: 0.001 }));
  const cobro = en(conteo[conteo.length - 1] + 0.06);
  campana(ctx, salida, cobro, 1975.53, 0.2, 0.9);
  campana(ctx, salida, cobro + 0.08, 2637.02, 0.22, 1.4);

  const escala = [1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02, 3135.96];
  for (let i = 0; i < 34; i++) {
    campana(ctx, salida, en(m.premio + 0.5 + azar() * 5.2), escala[Math.floor(azar() * escala.length)], 0.018 + azar() * 0.03, 0.9);
  }
  for (let i = 0; i < 420; i++) {
    const x = azar() ** 1.25;
    soplo(ctx, salida, {
      t: en(m.premio + 0.35 + x * 5.4),
      dur: 0.016 + azar() * 0.022,
      vol: (0.05 + azar() * 0.11) * Math.min(1, x * 9) * (1 - x) ** 0.7,
      desde: 800 + azar() * 1700,
      q: 1.3,
      ataque: 0.001,
      corrimiento: azar() * 1.8,
    });
  }

  return () => general.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
};
