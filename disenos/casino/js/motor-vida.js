import { azar, encuadrar, limitar, VUELTA } from "./trazo.js?v=25";

// Red neuronal de «Cómo participar»: los nodos cercanos se unen y el puntero los atrae.
export const red = (lienzo, _, alPintar) => {
  const ctx = lienzo.getContext("2d");
  const ALCANCE = 170;
  let ancho = 0;
  let alto = 0;
  let nodos = [];
  let raton = [-999, -999];

  alPintar((dt) => {
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, ancho, alto);
    for (const n of nodos) {
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      if (n.x < 0 || n.x > ancho) n.vx *= -1;
      if (n.y < 0 || n.y > alto) n.vy *= -1;
      n.x = limitar(n.x, 0, ancho);
      n.y = limitar(n.y, 0, alto);
    }
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ctx.fillStyle = "#1637ee";
    const linea = (x0, y0, x1, y1, alfa) => {
      ctx.globalAlpha = alfa;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    for (let i = 0; i < nodos.length; i++) {
      const a = nodos[i];
      const cerca = limitar(1 - Math.hypot(a.x - raton[0], a.y - raton[1]) / 240);
      for (let j = i + 1; j < nodos.length; j++) {
        const b = nodos[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < ALCANCE) linea(a.x, a.y, b.x, b.y, (1 - d / ALCANCE) * (0.16 + cerca * 0.6));
      }
      if (cerca) linea(a.x, a.y, ...raton, cerca * 0.6);
      ctx.globalAlpha = 0.24 + cerca * 0.7;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r * (1 + cerca), 0, VUELTA);
      ctx.fill();
    }
  });
  return {
    medir(medidas) {
      const cambio = medidas.ancho !== ancho;
      ({ ancho, alto } = medidas);
      encuadrar(lienzo, ctx, medidas);
      if (cambio) nodos = Array.from({ length: Math.round(limitar((ancho * alto) / 21000, 18, 62)) }, () => ({ x: azar(0, ancho), y: azar(0, alto), vx: azar(-14, 14), vy: azar(-14, 14), r: azar(2, 4.5) }));
    },
    apuntar(x, y) {
      raton = [x, y];
    },
  };
};

// Nieve de «Sorteo en vivo».
export const nieve = (lienzo, _, alPintar) => {
  const ctx = lienzo.getContext("2d");
  let ancho = 0;
  let alto = 0;
  let copos = [];

  alPintar((dt) => {
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, ancho, alto);
    ctx.fillStyle = "#ffffff";
    for (const c of copos) {
      c.f += dt;
      c.y += c.v * dt;
      c.x += Math.sin(c.f) * 14 * dt;
      if (c.y > alto + 6) Object.assign(c, { y: -6, x: azar(0, ancho) });
      ctx.globalAlpha = 0.25 + c.r * 0.12;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, VUELTA);
      ctx.fill();
    }
  });
  return {
    medir(medidas) {
      const cambio = medidas.ancho !== ancho;
      ({ ancho, alto } = medidas);
      encuadrar(lienzo, ctx, medidas);
      if (cambio) copos = Array.from({ length: Math.round(limitar((ancho * alto) / 11000, 34, 130)) }, () => ({ x: azar(0, ancho), y: azar(0, alto), r: azar(1, 3.6), v: azar(22, 70), f: azar(0, VUELTA) }));
    },
  };
};
