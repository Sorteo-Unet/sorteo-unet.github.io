import { azar, brillo, encuadrar, limitar, uno, VUELTA } from "./trazo.js?v=25";

// Fuegos artificiales: los cohetes que se lanzan con un toque, la fiesta de «¡Feliz Navidad!» y el confeti.
const PALETAS = [["#9db4ff", "#ffffff"], ["#35e6b4", "#ffffff"], ["#ffffff", "#35e6b4"], ["#ffc85c", "#ffffff"]];
const CONFETI = ["#9db4ff", "#35e6b4", "#ffffff"];
const GRAVEDAD = 900;

export const fuegos = (lienzo, { fino }, alPintar, avisar) => {
  const ctx = lienzo.getContext("2d");
  const destello = brillo("#ffffff", 64);
  let ancho = 0;
  let alto = 0;
  let cohetes = [];
  let particulas = [];
  let fogonazos = [];
  let papeles = [];
  let fiesta = null;
  let limpio = true;

  const copo = (x, y, r, giro) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = giro + (i * VUELTA) / 6;
      const [px, py] = [Math.cos(a), Math.sin(a)];
      ctx.moveTo(x, y);
      ctx.lineTo(x + px * r, y + py * r);
      for (const lado of [-0.6, 0.6]) {
        ctx.moveTo(x + px * r * 0.58, y + py * r * 0.58);
        ctx.lineTo(x + px * r * 0.58 + Math.cos(a + lado) * r * 0.36, y + py * r * 0.58 + Math.sin(a + lado) * r * 0.36);
      }
    }
    ctx.stroke();
  };

  const estallar = ({ x, y, colores, grande, tipo }) => {
    const cuantas = grande ? (fino ? 120 : 78) : fino ? 84 : 54;
    const giro = azar(0, VUELTA);
    const base = uno(colores);
    for (let i = 0; i < cuantas; i++) {
      const a = giro + (i / cuantas) * VUELTA + azar(-0.05, 0.05);
      const v = grande ? (tipo === 1 ? azar(255, 290) : azar(40, 320)) : azar(0.55, 1) * 330;
      particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, ritmo: grande ? azar(0.5, 0.9) : azar(0.65, 1.05), peso: 180, roce: 1.7, r: azar(1.3, 2.6), color: grande ? colores[i % 2] : Math.random() < 0.7 ? base : uno(colores), titila: tipo === 2, copo: false });
    }
    if (!grande) for (let i = 0; i < 7; i++) particulas.push({ x, y, vx: azar(-130, 130), vy: azar(-150, 40), vida: 1, ritmo: 0.42, peso: 70, roce: 1.4, r: azar(8, 14), giro: azar(0, 3), color: base, copo: true });
    fogonazos.push({ x, y, vida: 1, lado: grande ? 170 : 90 });
  };

  alPintar((dt) => {
    if (fiesta) {
      fiesta.t += dt;
      if (fiesta.t >= fiesta.proximo) {
        const cuantos = Math.random() < 0.35 ? 2 : 1;
        for (let i = 0; i < cuantos && fiesta.faltan > 0; i++, fiesta.faltan--) {
          const cima = azar(alto * 0.12, alto * 0.46);
          cohetes.push({ x: azar(ancho * 0.1, ancho * 0.9), y: alto + 8, vx: azar(-45, 45), vy: -Math.sqrt(2 * GRAVEDAD * (alto - cima)), colores: uno(PALETAS), grande: true, tipo: Math.floor(Math.random() * 3) });
        }
        fiesta.proximo = fiesta.t + azar(0.2, 0.5);
        if (!fiesta.faltan) fiesta = null;
      }
    }
    if (!fiesta && !cohetes.length && !particulas.length && !fogonazos.length && !papeles.length) {
      if (limpio) return;
      limpio = true;
      ctx.clearRect(0, 0, ancho, alto);
      return avisar("fin");
    }
    limpio = false;

    // Se borra poco a poco para que cada chispa deje estela.
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = papeles.length ? 1 : 1 - Math.exp(-dt * 15);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, ancho, alto);
    ctx.globalCompositeOperation = "lighter";

    cohetes = cohetes.filter((c) => {
      if (c.grande) {
        c.vy += GRAVEDAD * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      } else {
        c.t += dt / 0.65;
        const u = 1 - (1 - Math.min(1, c.t)) ** 2;
        c.x = c.x0 + (c.x1 - c.x0) * u;
        c.y = c.y0 + (c.y1 - c.y0) * u;
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.3, 0, VUELTA);
      ctx.fill();
      if (c.grande ? c.vy < -60 : c.t < 1) return true;
      estallar(c);
      return false;
    });

    fogonazos = fogonazos.filter((f) => (f.vida -= dt * 3.2) > 0);
    for (const f of fogonazos) {
      const lado = f.lado * (1.4 - f.vida);
      // Se acumula cuadro a cuadro: va según el tiempo para brillar igual a 60 que a 120.
      ctx.globalAlpha = f.vida * Math.min(1, dt * 12);
      ctx.drawImage(destello, f.x - lado, f.y - lado, lado * 2, lado * 2);
    }

    particulas = particulas.filter((p) => (p.vida -= dt * p.ritmo) > 0);
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    for (const p of particulas) {
      const freno = Math.exp(-p.roce * dt);
      p.vx *= freno;
      p.vy = p.vy * freno + p.peso * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.vida / 0.35) * (p.titila && Math.random() < 0.4 ? 0.25 : 1) * (p.copo ? 0.45 : 1);
      ctx.fillStyle = ctx.strokeStyle = p.color;
      if (p.copo) {
        p.giro += dt;
        copo(p.x, p.y, p.r, p.giro);
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + p.vida * 0.5), 0, VUELTA);
      ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
    papeles = papeles.filter((p) => (p.vida -= dt) > 0 && p.y < alto + 30);
    for (const p of papeles) {
      p.vy += 1500 * dt;
      p.vx *= Math.exp(-dt * 0.5);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.giro += p.vuelta * dt;
      ctx.save();
      ctx.globalAlpha = limitar(p.vida * 2);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.scale(1, Math.cos(p.giro * 1.3));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
      ctx.restore();
    }
  });

  return {
    medir(medidas) {
      ({ ancho, alto } = medidas);
      encuadrar(lienzo, ctx, medidas);
    },
    lanzar(x, y, colores) {
      const x0 = x + azar(-50, 50);
      cohetes.push({ x: x0, y: alto + 10, x0, y0: alto + 10, x1: x, y1: y, t: 0, colores, grande: false });
    },
    celebrar() {
      fiesta = { t: 0, proximo: 0.12, faltan: fino ? 20 : 15 };
    },
    confeti() {
      for (let i = 0; i < 140; i++) papeles.push({ x: ancho / 2 + azar(-60, 60), y: alto * 0.6, vx: azar(-520, 520), vy: azar(-1000, -320), giro: azar(0, VUELTA), vuelta: azar(-9, 9), ancho: azar(6, 12), alto: azar(8, 16), color: uno(CONFETI), vida: 3.4 });
    },
  };
};
