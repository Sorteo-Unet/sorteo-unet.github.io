// Utilidades de dibujo que comparten los motores. Sirven igual en la página y en el hilo.
export const VUELTA = Math.PI * 2;
export const azar = (min, max) => min + Math.random() * (max - min);
export const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];
export const limitar = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mezclar = (a, b, u) => a + (b - a) * u;

export const hojaDe = (ancho, alto) => {
  const [w, h] = [Math.max(1, Math.round(ancho)), Math.max(1, Math.round(alto))];
  return typeof document === "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
};

export const brillo = (color, radio, pasos = [[0, "#ffffff"], [0.22, `${color}dd`], [1, `${color}00`]]) => {
  const hoja = hojaDe(radio * 2, radio * 2);
  const g = hoja.getContext("2d");
  const d = g.createRadialGradient(radio, radio, 0, radio, radio, radio);
  for (const [donde, tono] of pasos) d.addColorStop(donde, tono);
  g.fillStyle = d;
  g.fillRect(0, 0, radio * 2, radio * 2);
  return hoja;
};

// Deja el lienzo a la densidad pedida y el pincel en píxeles CSS.
export const encuadrar = (lienzo, ctx, { densidad, ancho, alto }) => {
  lienzo.width = Math.round(ancho * densidad);
  lienzo.height = Math.round(alto * densidad);
  ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
};
