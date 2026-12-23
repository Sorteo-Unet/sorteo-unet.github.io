import { azar, encuadrar, hojaDe, limitar, VUELTA } from "./trazo.js?v=25";

// Guirnalda de bombillos que se mecen con el scroll y cambian de color al tocarlos.
const COLORES = ["#9db4ff", "#35e6b4", "#35e6b4", "#ffffff"];
const CABLE = "#5c78ff";
const LADO = 23;
const MODOS = [
  (t, n) => (t - ((n * 0.37) % 2)) / 2.2,
  (t, n) => (t - n * 0.09) / 1.2,
  (t, n) => (t - (n % 2) * 0.7) / 1.4,
];

export const colgar = (ancho) => {
  const tramos = Math.max(2, Math.round(ancho / 210));
  const paso = (ancho + 40) / tramos;
  const curvas = [];
  const focos = [];
  for (let i = 0; i < tramos; i++) {
    const [x0, x2] = [-20 + i * paso, -20 + (i + 1) * paso];
    const [y0, y2] = i % 2 ? [12, 8] : [8, 12];
    const [x1, y1] = [(x0 + x2) / 2, 56];
    curvas.push([x0, y0, x1, y1, x2, y2]);
    for (const t of [0.2, 0.4, 0.6, 0.8]) focos.push({ x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t ** 2 * x2, y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t ** 2 * y2 });
  }
  return { curvas, focos };
};

export const guirnalda = (lienzo, { quieto }, alPintar) => {
  const ctx = lienzo.getContext("2d");
  let ancho = 0;
  let alto = 0;
  let curvas = [];
  let focos = [];
  let vidrios = [];
  let reloj = 0;

  const soplar = (color, densidad) => {
    const hoja = hojaDe(LADO * 2 * densidad, LADO * 2 * densidad);
    const g = hoja.getContext("2d");
    g.scale(densidad, densidad);
    g.translate(LADO, LADO);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 18);
    d.addColorStop(0, `${color}cc`);
    d.addColorStop(1, `${color}00`);
    g.save();
    g.scale(1, 21 / 18);
    g.fillStyle = d;
    g.fillRect(-19, -19, 38, 38);
    g.restore();
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, 0, 6, 9, 0, 0, VUELTA);
    g.fill();
    return hoja;
  };

  const pintar = (dt) => {
    reloj += dt;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, ancho, alto);
    ctx.strokeStyle = ctx.fillStyle = CABLE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [x0, y0, x1, y1, x2, y2] of curvas) {
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
    }
    ctx.stroke();
    const vez = reloj / 9;
    const [de, a] = [MODOS[(Math.floor(vez) + 2) % 3], MODOS[Math.floor(vez) % 3]];
    const cambio = vez < 1 ? 1 : limitar((vez % 1) * 12);
    const luz = (modo, n) => 0.65 + 0.35 * Math.cos(modo(reloj, n) * VUELTA);
    focos.forEach((f, n) => {
      f.velocidad += (-90 * f.angulo - 5.5 * f.velocidad) * dt;
      f.angulo += f.velocidad * dt;
      const prende = quieto ? 1 : limitar((reloj - 0.25 - n * 0.055) / 0.4);
      const fuerza = quieto ? 1 : 0.16 + (luz(de, n) * (1 - cambio) + luz(a, n) * cambio - 0.16) * prende;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate((f.angulo * Math.PI) / 180);
      ctx.globalAlpha = 0.16 + 0.84 * prende;
      ctx.beginPath();
      (ctx.roundRect ?? ctx.rect).call(ctx, -4, -1, 8, 8, 2);
      ctx.fill();
      ctx.globalAlpha = fuerza;
      ctx.drawImage(vidrios[f.color], -LADO, 15 - LADO, LADO * 2, LADO * 2);
      ctx.restore();
    });
  };

  if (!quieto) alPintar(pintar);
  return {
    medir(medidas) {
      const cambio = medidas.ancho !== ancho;
      ({ ancho, alto } = medidas);
      encuadrar(lienzo, ctx, medidas);
      vidrios = COLORES.map((color) => soplar(color, medidas.densidad));
      if (cambio) {
        const nueva = colgar(ancho);
        curvas = nueva.curvas;
        focos = nueva.focos.map((f, n) => ({ ...f, color: n % COLORES.length, angulo: quieto ? 0 : azar(-16, 16), velocidad: 0 }));
      }
      pintar(0);
    },
    empujar(fuerza, cerca) {
      for (const f of focos) if (cerca === undefined || Math.abs(f.x - cerca) < 70) f.velocidad = limitar(f.velocidad + fuerza * azar(0.6, 1.4), -900, 900);
    },
    tocar(n) {
      const f = focos[n];
      if (!f) return;
      f.color = (f.color + 1) % COLORES.length;
      f.velocidad += azar(180, 300) * (Math.random() < 0.5 ? -1 : 1);
    },
  };
};
