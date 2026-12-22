import { azar, brillo, encuadrar, hojaDe, limitar, VUELTA } from "./trazo.js?v=23";

// Fondo de la página: pistas de circuito con pulsos, nieve en tres profundidades, chispas y una estrella fugaz.
const COLORES = ["#9db4ff", "#35e6b4", "#35e6b4", "#ffffff"];
const MARGEN = 320;
const CAPAS = [
  { por: 26000, tope: 46, radio: [0.6, 1.4], caida: [10, 24], alfa: [0.25, 0.5], paralaje: 0.04 },
  { por: 52000, tope: 24, radio: [1.4, 2.4], caida: [24, 44], alfa: [0.3, 0.6], paralaje: 0.1 },
  { por: 190000, tope: 7, radio: [6, 11], caida: [46, 72], alfa: [0.07, 0.15], paralaje: 0.24 },
];
const DIRECCIONES = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

export const fondo = (lienzo, { quieto }, alPintar) => {
  const ctx = lienzo.getContext("2d");
  const brillos = COLORES.map((color) => brillo(color, 24));
  const bruma = brillo("#ffffff", 32);
  let ancho = 0;
  let alto = 0;
  let densidad = 1;
  let capa = null;
  let pistas = [];
  let copos = [];
  let destellos = [];
  let vivas = [];
  let fugaz = null;
  let proxima = 4;
  let viento = 0;
  let y = 0;
  let meta = 0;
  let cuadros = 0;
  let sumados = 0;

  const copo = (nivel, arriba) => ({
    nivel,
    x: azar(0, ancho),
    y: arriba ? -14 : azar(0, alto),
    radio: azar(...nivel.radio),
    caida: azar(...nivel.caida),
    alfa: azar(...nivel.alfa),
    fase: azar(0, VUELTA),
  });

  const trazar = () => {
    const paso = 36;
    const extension = alto + MARGEN;
    const cantidad = Math.round(limitar((ancho * extension) / 70000, 8, 26));
    pistas = [];
    for (let n = 0; n < cantidad; n++) {
      let px = Math.round(azar(0, ancho) / paso) * paso;
      let py = Math.round(azar(0, extension) / paso) * paso;
      let direccion = Math.floor(Math.random() * 4) * 2;
      const puntos = [[px, py]];
      const tramos = 3 + Math.floor(Math.random() * 4);
      for (let t = 0; t < tramos; t++) {
        const largo = (direccion % 2 ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 6)) * paso;
        px += DIRECCIONES[direccion][0] * largo;
        py += DIRECCIONES[direccion][1] * largo;
        puntos.push([px, py]);
        direccion = (direccion + (Math.random() < 0.5 ? 1 : 7)) % 8;
      }
      const largos = [0];
      for (let i = 1; i < puntos.length; i++) largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
      const total = largos[largos.length - 1];
      pistas.push({ puntos, largos, total, s: azar(0, total), paso: azar(70, 150), espera: azar(0, 4), color: n % COLORES.length, llego: false });
    }
    capa = hojaDe(ancho * densidad, extension * densidad);
    const pincel = capa.getContext("2d");
    pincel.scale(densidad, densidad);
    pincel.lineWidth = 2;
    pincel.lineJoin = pincel.lineCap = "round";
    pincel.strokeStyle = "rgba(255, 255, 255, 0.2)";
    pincel.fillStyle = "#1637ee";
    for (const { puntos } of pistas) {
      pincel.beginPath();
      puntos.forEach(([a, b]) => pincel.lineTo(a, b));
      pincel.stroke();
      for (const [a, b] of [puntos[0], puntos[puntos.length - 1]]) {
        pincel.beginPath();
        pincel.arc(a, b, 5, 0, VUELTA);
        pincel.fill();
        pincel.stroke();
      }
    }
  };

  const posicion = ({ puntos, largos }, s) => {
    let i = 1;
    while (i < largos.length - 1 && largos[i] < s) i++;
    const f = limitar((s - largos[i - 1]) / (largos[i] - largos[i - 1] || 1));
    return [puntos[i - 1][0] + (puntos[i][0] - puntos[i - 1][0]) * f, puntos[i - 1][1] + (puntos[i][1] - puntos[i - 1][1]) * f];
  };

  const pintarPistas = (dt) => {
    for (const pista of pistas) {
      if (pista.espera > 0) {
        pista.espera -= dt;
        continue;
      }
      pista.s += pista.paso * dt;
      if (!pista.llego && pista.s >= pista.total) {
        pista.llego = true;
        const [x, py] = pista.puntos[pista.puntos.length - 1];
        destellos.push({ x, y: py, vida: 1, color: pista.color });
      }
      if (pista.s > pista.total + 60) {
        Object.assign(pista, { s: 0, llego: false, espera: azar(0.6, 5) });
        continue;
      }
      ctx.fillStyle = COLORES[pista.color];
      for (let k = 0; k < 6; k++) {
        const s = pista.s - k * 9;
        if (s < 0 || s > pista.total) continue;
        const [x, py] = posicion(pista, s);
        ctx.globalAlpha = 0.9 - k * 0.15;
        ctx.beginPath();
        ctx.arc(x, py, 2.6 - k * 0.3, 0, VUELTA);
        ctx.fill();
        if (!k) ctx.drawImage(brillos[pista.color], x - 15, py - 15, 30, 30);
      }
    }
    destellos = destellos.filter((d) => (d.vida -= dt * 1.6) > 0);
    ctx.lineWidth = 2;
    for (const d of destellos) {
      ctx.globalAlpha = d.vida;
      ctx.strokeStyle = COLORES[d.color];
      ctx.beginPath();
      ctx.arc(d.x, d.y, 5 + (1 - d.vida) * 18, 0, VUELTA);
      ctx.stroke();
    }
  };

  const pintarFugaz = (dt) => {
    proxima -= dt;
    if (proxima < 0 && !fugaz) {
      proxima = azar(6, 11);
      if (y < alto * 0.6) fugaz = { x: ancho * azar(0.35, 0.7), y: alto * azar(0.08, 0.2), t: 0 };
    }
    if (!fugaz) return;
    fugaz.t += dt;
    const x = fugaz.x + fugaz.t * 760;
    const py = fugaz.y + fugaz.t * 250;
    const cola = ctx.createLinearGradient(x, py, x - 190, py - 62);
    cola.addColorStop(0, "#ffffff");
    cola.addColorStop(1, "#ffffff00");
    ctx.globalAlpha = limitar(1.1 - fugaz.t);
    ctx.strokeStyle = cola;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x - 190, py - 62);
    ctx.stroke();
    if (fugaz.t > 1.1) fugaz = null;
  };

  const pintar = (dt) => {
    sumados += dt;
    if (++cuadros === 120) {
      if (sumados / cuadros > 0.024 && copos.length > 20) copos = copos.filter((_, i) => i % 2);
      cuadros = sumados = 0;
    }
    const antes = y;
    y += (meta - y) * (1 - Math.exp(-dt * 20));
    const delta = y - antes;
    const corrimiento = Math.min(MARGEN, y * 0.07);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, ancho, alto);
    ctx.drawImage(capa, 0, -corrimiento, ancho, alto + MARGEN);

    ctx.globalCompositeOperation = "lighter";
    ctx.save();
    ctx.translate(0, -corrimiento);
    pintarPistas(dt);
    ctx.restore();
    pintarFugaz(dt);
    vivas = vivas.filter((chispa) => (chispa.vida -= dt * 1.5) > 0);
    for (const chispa of vivas) {
      chispa.vy += 520 * dt;
      chispa.x += chispa.vx * dt;
      chispa.y += chispa.vy * dt;
      ctx.globalAlpha = chispa.vida;
      ctx.drawImage(brillos[chispa.color], chispa.x - 7, chispa.y - 7, 14, 14);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ffffff";
    viento *= Math.exp(-dt * 2.4);
    for (const c of copos) {
      c.fase += dt * 0.9;
      c.y += c.caida * dt - delta * c.nivel.paralaje;
      c.x += (Math.sin(c.fase) * 9 + viento * c.nivel.paralaje * 40) * dt;
      if (c.y > alto + 14) Object.assign(c, copo(c.nivel, true));
      else if (c.y < -16) c.y += alto + 28;
      if (c.x < -14) c.x += ancho + 28;
      else if (c.x > ancho + 14) c.x -= ancho + 28;
      ctx.globalAlpha = c.alfa;
      if (c.radio > 4) ctx.drawImage(bruma, c.x - c.radio, c.y - c.radio, c.radio * 2, c.radio * 2);
      else {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radio, 0, VUELTA);
        ctx.fill();
      }
    }
  };

  if (!quieto) alPintar(pintar);
  return {
    medir(medidas) {
      const cambio = medidas.ancho !== ancho || Math.abs(medidas.alto - alto) > 140 || !capa;
      ({ ancho, alto, densidad } = medidas);
      encuadrar(lienzo, ctx, medidas);
      if (cambio) {
        trazar();
        copos = quieto ? [] : CAPAS.flatMap((nivel) => Array.from({ length: Math.min(nivel.tope, Math.round((ancho * alto) / nivel.por)) }, () => copo(nivel, false)));
      }
      ctx.drawImage(capa, 0, 0, ancho, alto + MARGEN);
    },
    desplazar(valor) {
      meta = valor;
    },
    soplar(valor) {
      viento = limitar(viento + valor, -3, 3);
    },
    chispas(x, py, color) {
      for (let i = 0; i < 18; i++) vivas.push({ x, y: py, vx: azar(-170, 170), vy: azar(-240, 30), vida: azar(0.5, 1), color });
    },
  };
};
