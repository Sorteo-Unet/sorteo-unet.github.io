import { limitar, mezclar, VUELTA } from "./trazo.js?v=21";

// Tiempos y giro de la escena del ganador. La página y el motor calculan lo mismo por separado, a partir del nombre.
export const GAJOS = 24;
export const PASO = VUELTA / GAJOS;
export const DENTRO = 0.85;
export const TONOS = ["#9db4ff", "#9db4ff", "#35e6b4", "#35e6b4", "#ffffff", "#9db4ff"];
export const DURACION = { entrada: 0.75, cuenta: 2.7, giro: 8.8, silencio: 0.6, premio: 7, salida: 0.55 };
const VUELTAS = 8;

export const marcas = {};
marcas.fin = Object.entries(DURACION).reduce((suma, [fase, segundos]) => {
  marcas[fase] = suma;
  return suma + segundos;
}, 0);

export const suave = (u) => u * u * (3 - 2 * u);
export const tramo = (t, desde, hasta) => limitar((t - desde) / (hasta - desde));
export const modulo = (n, m) => ((n % m) + m) % m;
export const elastico = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 2 ** (-9 * u) * Math.sin((u * 9 - 0.75) * (VUELTA / 3)) + 1);
export const tensar = (t) => suave(tramo(t, marcas.silencio - 3.7, marcas.silencio - 0.8));

// Medidas de la rueda según la pantalla.
export const encuadre = (ancho, alto) => ({
  R: Math.min(ancho * 0.4, alto * (alto >= ancho ? 0.29 : 0.27)),
  CX: ancho / 2,
  CY: alto * (alto >= ancho ? 0.42 : 0.45),
});

// Corre cada evento cuando llega su hora. Si la pestaña estuvo oculta, los que ya pasaron se saltan, salvo los de `siempre`.
export const agenda = (eventos) => {
  const cola = [...eventos].sort((a, b) => a.t - b.t);
  return (t) => {
    while (cola.length && cola[0].t <= t) {
      const evento = cola.shift();
      if (evento.siempre || t - evento.t < 0.5) evento.hacer();
    }
  };
};

export const aleatorio = (texto) => {
  let s = 2166136261;
  for (const letra of texto) s = Math.imul(s ^ letra.codePointAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};

// Todo el giro se calcula antes de empezar: así la rueda, los clics y el sonido salen de los mismos tiempos.
export const planear = ({ puesto, nombre, corto, nombres }) => {
  const azar = aleatorio(`${puesto}|${nombre}`);
  const gajo = Math.floor(azar() * GAJOS);
  const otros = nombres.filter((n) => n !== corto);
  const bolsa = otros.length ? otros : [corto];
  const rotulos = [];
  while (rotulos.length < GAJOS) {
    const resto = [...bolsa];
    while (resto.length && rotulos.length < GAJOS) rotulos.push(resto.splice(Math.floor(azar() * resto.length), 1)[0]);
  }
  rotulos[gajo] = corto;

  const N = 3000;
  const curva = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const u = (i - 0.5) / N;
    curva[i] = curva[i - 1] + Math.min(1, u / 0.09) ** 1.5 * (1 - u) ** 2.3;
  }
  const total = curva[N];
  const final = VUELTAS * VUELTA - (gajo + DENTRO) * PASO;
  const avance = (t) => {
    const x = limitar(t / DURACION.giro) * N;
    const i = Math.min(N - 1, Math.floor(x));
    return (final * mezclar(curva[i], curva[i + 1], x - i)) / total;
  };
  const cruces = [];
  for (let i = 1, k = 1; i <= N; i++) {
    const antes = (final * curva[i - 1]) / total;
    const despues = (final * curva[i]) / total;
    for (; k * PASO <= despues; k++) {
      cruces.push({ t: ((i - 1 + (k * PASO - antes) / (despues - antes)) / N) * DURACION.giro, gajo: modulo(-k - 1, GAJOS) });
    }
  }
  const velocidad = (t) => (t <= 0 || t >= DURACION.giro ? 0 : (avance(t) - avance(t - 0.02)) / 0.02);
  let maxima = 0;
  for (let t = 0.1; t < DURACION.giro; t += 0.05) maxima = Math.max(maxima, velocidad(t));

  return {
    marcas,
    gajo,
    rotulos,
    avance,
    cruces,
    rapidez: (t) => velocidad(t) / maxima,
    latidos: [-3.3, -2.5, -1.8, -1.2, -0.55].map((d) => marcas.silencio + d),
    conteo: Array.from({ length: 22 }, (_, i) => marcas.premio + 1.55 + 1.15 * (i / 21) ** 1.7),
    azar: aleatorio(`sonido|${nombre}`),
  };
};
