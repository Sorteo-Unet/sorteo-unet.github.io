import { agenda, aleatorio, DENTRO, elastico, encuadre, GAJOS, marcas, modulo, PASO, planear, suave, tensar, TONOS, tramo } from "./plan.js?v=25";
import { brillo, encuadrar, hojaDe, limitar, mezclar, VUELTA } from "./trazo.js?v=25";

// Dibujo de la escena del ganador. Los textos los pone la página (escena.js); aquí van la rueda, las luces y el confeti.
const LUCES = 48;
const FIESTA = ["#35e6b4", "#ffffff", "#9db4ff", "#35e6b4", "#ffffff", "#9db4ff"];
const TINTA = "#070c2b";

const foco = (color) => brillo(color, 64, [[0, "#ffffff"], [0.15, `${color}ee`], [0.4, `${color}4d`], [1, `${color}00`]]);
const aura = (color) => brillo(color, 64, [[0, `${color}cc`], [0.5, `${color}40`], [1, `${color}00`]]);

const rayosDe = (color, cuantos) => {
  const lado = 900;
  const hoja = hojaDe(lado, lado);
  const g = hoja.getContext("2d");
  const d = g.createRadialGradient(0, 0, 30, 0, 0, lado / 2);
  d.addColorStop(0, `${color}b8`);
  d.addColorStop(0.45, `${color}48`);
  d.addColorStop(1, `${color}00`);
  g.translate(lado / 2, lado / 2);
  g.fillStyle = d;
  for (let i = 0; i < cuantos; i++) {
    const a = (i / cuantos) * VUELTA;
    const medio = (VUELTA / cuantos) * 0.27;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, lado / 2, a - medio, a + medio);
    g.closePath();
    g.fill();
  }
  return hoja;
};

const papeleria = (azar) => {
  const entre = (min, max) => min + azar() * (max - min);
  let papeles = [];
  const echar = (x, y, angulo, fuerza) =>
    papeles.push({ x, y, vx: Math.cos(angulo) * fuerza, vy: Math.sin(angulo) * fuerza, giro: entre(0, VUELTA), vuelta: entre(-7, 7), fase: entre(0, VUELTA), ancho: entre(7, 13), alto: entre(9, 17), color: FIESTA[Math.floor(azar() * FIESTA.length)] });
  return {
    echar,
    canones(cuantos, fuerza, W, H) {
      for (let i = 0; i < cuantos; i++) {
        echar(-8, H * 0.94, entre(-1.36, -0.82), entre(...fuerza) * (H / 844));
        echar(W + 8, H * 0.94, Math.PI + entre(0.82, 1.36), entre(...fuerza) * (H / 844));
      }
    },
    mover(dt, H) {
      papeles = papeles.filter((c) => c.y < H + 30);
      for (const c of papeles) {
        const freno = Math.exp(-1.25 * dt);
        c.vx *= freno;
        c.vy = c.vy * freno + 620 * dt;
        if (c.vy > 190) c.vy = mezclar(190, c.vy, Math.exp(-5 * dt));
        c.fase += dt * 5;
        c.x += (c.vx + Math.sin(c.fase * 0.7) * 34) * dt;
        c.y += c.vy * dt;
        c.giro += c.vuelta * dt;
      }
    },
    pintar(ctx) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      for (const c of papeles) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.giro);
        ctx.scale(1, Math.cos(c.fase));
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.ancho / 2, -c.alto / 2, c.ancho, c.alto);
        ctx.restore();
      }
    },
  };
};

// Segundos desde que empezó la escena. `inicio` viene de la página como hora absoluta, porque cada hilo cuenta desde cero.
const desdeInicio = (reloj, inicio) => Math.max(0, reloj + (performance.timeOrigin - inicio) / 1000);

export const escena = (lienzo, { plan, origen, fino }, alPintar, avisar) => {
  const g = lienzo.getContext("2d");
  const { gajo, avance, cruces, rapidez, latidos } = planear(plan);
  const azar = aleatorio(`chispas|${plan.nombre}`);
  const entre = (min, max) => min + azar() * (max - min);
  const uno = (lista) => lista[Math.floor(azar() * lista.length)];
  const papeles = papeleria(azar);

  const auras = { azul: aura("#1637ee"), claro: aura("#9db4ff"), menta: aura("#35e6b4"), blanco: foco("#ffffff") };
  const luces = TONOS.map(foco);
  const fiesta = FIESTA.map(foco);
  const calido = foco("#ffb54a");
  const rayos = [rayosDe("#35e6b4", 14), rayosDe("#9db4ff", 9)];
  const vineta = hojaDe(256, 256);
  {
    const v = vineta.getContext("2d");
    const d = v.createRadialGradient(128, 118, 40, 128, 128, 182);
    d.addColorStop(0, "rgba(2, 3, 9, 0)");
    d.addColorStop(0.55, "rgba(2, 3, 9, 0.55)");
    d.addColorStop(1, "rgba(2, 3, 9, 0.98)");
    v.fillStyle = d;
    v.fillRect(0, 0, 256, 256);
  }

  let medidas = null;
  let img = null;
  let inicio = null;
  let listo = false;
  let previo = 0;
  let calidad = 1;
  let abundancia = fino ? 1 : 0.8;
  let medidos = 0;
  let medido = 0;
  let [W, H, R, CX, CY] = [0, 0, 0, 0, 0];
  let pistas = [];
  let capaPistas = null;

  const ajustar = () => {
    const densidad = Math.max(0.75, medidas.densidad * calidad);
    ({ ancho: W, alto: H } = medidas);
    ({ R, CX, CY } = encuadre(W, H));
    encuadrar(lienzo, g, { densidad, ancho: W, alto: H });
    pistas = [];
    const parado = H >= W;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const grados of [20, 44, 67]) {
          const a = (grados * Math.PI) / 180;
          const x1 = CX + sx * Math.sin(a) * R * 1.2;
          const y1 = CY + sy * Math.cos(a) * R * 1.2;
          const q = parado ? limitar(W / 2 - 12 - Math.abs(x1 - CX), 0, 42) : limitar(H / 2 - 12 - Math.abs(y1 - CY), 0, 58);
          const [x2, y2] = [x1 + sx * q, y1 + sy * q];
          const puntos = [parado ? [x2, sy < 0 ? -14 : H + 14] : [sx < 0 ? -14 : W + 14, y2], [x2, y2], [x1, y1]];
          const largos = [0];
          for (let i = 1; i < puntos.length; i++) largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
          pistas.push({ puntos, largos, total: largos[largos.length - 1] });
        }
      }
    }
    capaPistas = hojaDe(W * densidad, H * densidad);
    const p = capaPistas.getContext("2d");
    p.scale(densidad, densidad);
    p.lineWidth = 2;
    p.lineJoin = "round";
    p.strokeStyle = p.fillStyle = "#9db4ff";
    for (const { puntos } of pistas) {
      p.beginPath();
      puntos.forEach(([x, y]) => p.lineTo(x, y));
      p.stroke();
      p.beginPath();
      p.arc(puntos[2][0], puntos[2][1], 4, 0, VUELTA);
      p.fill();
    }
  };

  const enPista = ({ puntos, largos }, s) => {
    let i = 1;
    while (i < largos.length - 1 && largos[i] < s) i++;
    const f = limitar((s - largos[i - 1]) / (largos[i] - largos[i - 1] || 1));
    return [mezclar(puntos[i - 1][0], puntos[i][0], f), mezclar(puntos[i - 1][1], puntos[i][1], f)];
  };

  let pulsos = [];
  let chispas = [];
  let brasas = [];
  let anillos = [];
  let destello = 0;
  let sacudida = 0;
  let pulso = 0;
  let golpe = 0;
  let encendido = 0;
  let fase = 0;
  let aguja = 0;
  let agujaV = 0;
  let siguiente = 0;
  let ultimo = -1;
  let gano = false;

  const recorrer = (sprite, sentido, tiempo) => {
    for (const pista of pistas) pulsos.push({ pista, s: sentido > 0 ? 0 : pista.total, v: (sentido * pista.total) / (tiempo * entre(0.85, 1.1)), sprite });
  };
  const soltar = (cuantas, x, y, { fuerza, sprites = fiesta, vida = [0.6, 1.3], peso = 420, roce = 1.7, tam = [5, 15] }) => {
    for (let i = 0; i < cuantas * abundancia; i++) {
      const a = entre(0, VUELTA);
      const v = entre(...fuerza);
      chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, ritmo: 1 / entre(...vida), peso, roce, tam: entre(...tam), sprite: uno(sprites) });
    }
  };
  const canones = (cuantos, fuerza) => papeles.canones(Math.round(cuantos * abundancia * 0.84), fuerza, W, H);
  const fuego = (px, py, sprites) => {
    const [x, y] = [W * px, H * py];
    soltar(64, x, y, { fuerza: [60, 330], sprites, vida: [0.8, 1.5], peso: 190, roce: 1.5, tam: [5, 12] });
    anillos.push({ x, y, t: 0, dura: 0.5, hasta: R * 0.8, ancho: 5, color: "#ffffff" });
  };

  const eventos = agenda([
    ...[0, 1, 2].map((i) => ({
      t: marcas.cuenta + i * 0.9,
      hacer() {
        recorrer(luces[[4, 0, 2][i]], 1, 0.72);
        golpe = 1;
        anillos.push({ x: CX, y: CY, t: 0, dura: 0.7, hasta: R * 1.9, ancho: 5, color: "#ffffff" });
      },
    })),
    {
      t: marcas.giro,
      hacer() {
        encendido = 1;
        golpe = 1.4;
        sacudida = 0.45;
        recorrer(auras.blanco, 1, 0.5);
        anillos.push({ x: CX, y: CY, t: 0, dura: 0.8, hasta: R * 2.4, ancho: 9, color: "#ffffff" });
        soltar(60, CX, CY, { fuerza: [R * 2, R * 4.4], sprites: luces, vida: [0.4, 0.8], peso: 0, roce: 2.4 });
      },
    },
    ...latidos.map((t) => ({ t, hacer: () => (pulso = 1) })),
    {
      t: marcas.premio,
      siempre: true,
      hacer() {
        gano = true;
        destello = sacudida = encendido = 1;
        recorrer(fiesta[0], -1, 0.6);
        for (const [i, color] of ["#ffffff", "#35e6b4", "#35e6b4"].entries()) anillos.push({ x: CX, y: CY, t: -i * 0.1, dura: 0.9, hasta: Math.max(W, H) * 0.8, ancho: 16 - i * 4, color });
        soltar(170, CX, CY, { fuerza: [160, 980], vida: [0.8, 1.9], peso: 320, roce: 2.1, tam: [6, 19] });
        canones(72, [760, 1380]);
      },
    },
    { t: marcas.premio + 0.75, hacer: () => fuego(0.2, 0.17, [fiesta[2], fiesta[1]]) },
    { t: marcas.premio + 1.0, hacer: () => canones(44, [680, 1240]) },
    { t: marcas.premio + 1.25, hacer: () => fuego(0.82, 0.14, [fiesta[3], fiesta[1]]) },
    { t: marcas.premio + 1.8, hacer: () => fuego(0.5, 0.1, [fiesta[4], fiesta[5], fiesta[1]]) },
    { t: marcas.premio + 2.72, hacer: () => canones(26, [640, 1120]) },
  ]);

  const avanzar = (t, dt) => {
    eventos(t);
    destello = Math.max(0, destello - dt * 1.9);
    sacudida = Math.max(0, sacudida - dt * 1.7);
    pulso *= Math.exp(-dt * 3.4);
    golpe *= Math.exp(-dt * 6);
    encendido = Math.max(0, encendido - dt * 0.55);

    const girado = t - marcas.giro;
    const veloz = rapidez(girado);
    fase += dt * (0.35 + veloz * 2.6);
    while (siguiente < cruces.length && cruces[siguiente].t <= girado) siguiente++;
    const actual = siguiente ? cruces[siguiente - 1].gajo : GAJOS - 1;
    if (girado > 0 && !gano && actual !== ultimo) {
      ultimo = actual;
      golpe = Math.max(golpe, 0.35 + (1 - veloz) * 0.65);
    }
    const resto = modulo(avance(girado) / PASO, 1);
    const meta = girado > 0 && !gano ? -0.5 * suave(tramo(resto, 0.62, 1)) * (veloz > 0.35 ? 0.6 : 1) : 0;
    // Pasos cortos: el resorte de la aguja se desbocaría con un cuadro largo.
    for (let falta = dt; falta > 0; falta -= 0.01) {
      const h = Math.min(0.01, falta);
      agujaV += ((meta - aguja) * 1500 - agujaV * 34) * h;
      aguja += agujaV * h;
    }

    if (girado > 0.2 && veloz > 0.45 && azar() < dt * 60) {
      const a = entre(0, VUELTA);
      chispas.push({ x: CX + Math.cos(a) * R * 1.12, y: CY + Math.sin(a) * R * 1.12, vx: -Math.sin(a) * R * 2.6 * veloz + Math.cos(a) * 60, vy: Math.cos(a) * R * 2.6 * veloz + Math.sin(a) * 60, vida: 1, ritmo: 2.4, peso: 0, roce: 1.4, tam: entre(4, 9), sprite: uno(luces) });
    }
    if (gano && t < marcas.premio + 4.6 && azar() < dt * 28 * abundancia) papeles.echar(entre(0, W), -16, Math.PI / 2, entre(40, 160));
    if (gano && t > marcas.premio + 1.6 && azar() < dt * 16) brasas.push({ x: entre(0, W), y: H + 12, v: entre(34, 92), fase: entre(0, VUELTA), vida: 1, tam: entre(4, 11) });

    pulsos = pulsos.filter((p) => ((p.s += p.v * dt), p.v > 0 ? p.s < p.pista.total : p.s > 0));
    chispas = chispas.filter((c) => (c.vida -= dt * c.ritmo) > 0);
    for (const c of chispas) {
      const freno = Math.exp(-c.roce * dt);
      c.vx *= freno;
      c.vy = c.vy * freno + c.peso * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
    }
    papeles.mover(dt, H);
    brasas = brasas.filter((b) => (b.vida -= dt * 0.22) > 0);
    for (const b of brasas) {
      b.fase += dt;
      b.y -= b.v * dt;
      b.x += Math.sin(b.fase) * 12 * dt;
    }
    anillos = anillos.filter((a) => (a.t += dt) < a.dura);
  };

  const luz = (sprite, x, y, tam, alfa) => {
    if (alfa <= 0.004) return;
    g.globalAlpha = Math.min(1, alfa);
    g.drawImage(sprite, x - tam, y - tam, tam * 2, tam * 2);
  };
  const pieza = (nombre, medio) => g.drawImage(img[nombre], -R * medio, -R * medio, R * medio * 2, R * medio * 2);

  // Aguja y centro sencillos, para cuando las imágenes de la ruleta no cargan.
  const agujaSencilla = () => {
    g.beginPath();
    g.arc(0, 0, R * 0.19 * (1 + golpe * 0.07), 0, VUELTA);
    g.fillStyle = TINTA;
    g.fill();
    g.lineWidth = R * 0.016;
    g.strokeStyle = "#35e6b4";
    g.stroke();
    g.save();
    g.translate(0, -R * 1.2);
    g.rotate(aguja);
    g.beginPath();
    g.moveTo(0, R * 0.27);
    g.lineTo(-R * 0.085, 0);
    g.arc(0, 0, R * 0.085, Math.PI, 0);
    g.closePath();
    g.fillStyle = "#ffffff";
    g.fill();
    g.stroke();
    g.restore();
  };

  const pintar = (t) => {
    const casino = Boolean(img.aro);
    const abre = suave(tramo(t, 0, 0.72));
    const girado = t - marcas.giro;
    const veloz = rapidez(girado);
    const desde = t - marcas.premio;
    const tension = gano ? 1 - suave(tramo(desde, 0, 0.14)) : tensar(t);
    const calla = gano ? 0 : tramo(t, marcas.silencio, marcas.silencio + 0.2);
    const calma = suave(tramo(desde, 2.8, 4.2));
    const grande = Math.max(W, H);

    const atras = -0.24 * suave(tramo(t, marcas.giro - 0.5, marcas.giro - 0.02)) * (1 - suave(tramo(girado, 0, 0.6)));
    const asiento = gano ? (DENTRO - 0.5) * PASO * elastico(tramo(desde, 0, 1)) : 0;
    const angulo = avance(girado) + atras + asiento;

    const zoom = (1 + 0.62 * tension + golpe * 0.018) * (gano ? mezclar(0.8, 0.94, elastico(tramo(desde, 0.02, 1.2))) : 1);
    const escala = mezclar((origen?.r ?? R * 0.6) / R, 1, abre) * zoom;
    const temblor = sacudida ** 2 * 15;
    const x = mezclar(origen?.x ?? CX, CX, abre) + Math.sin(t * 71) * temblor;
    const y = mezclar(origen?.y ?? CY, CY, abre) + R * 1.02 * tension + Math.cos(t * 83) * temblor;

    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.fillStyle = TINTA;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    luz(auras.azul, CX, CY, grande * 0.62, (gano ? 0.35 : 0.75 - tension * 0.65) * abre * (1 - calla));
    luz(auras.claro, CX, CY, grande * 0.55, veloz * 0.6);
    luz(auras.claro, CX, CY, grande * (0.5 + pulso * 0.1), tension * (0.3 + pulso * 0.42) * (1 - calla));
    if (gano) {
      const respira = Math.sin(t * 1.7) * 0.06 * calma;
      luz(auras.claro, CX, CY, grande * 0.85, 0.8);
      luz(auras.claro, CX, H * 0.98, grande * 0.62, 0.5 - calma * 0.2);
      luz(auras.menta, CX, CY, grande * (0.44 + respira * 0.3), 0.7 + 0.3 * Math.exp(-desde * 2) + respira);
    }

    g.globalAlpha = (0.16 + encendido * 0.75) * abre * (1 - tension * 0.7);
    g.drawImage(capaPistas, 0, 0, W, H);
    for (const p of pulsos) {
      for (let k = 0; k < 7; k++) {
        const s = p.s - Math.sign(p.v) * k * 9;
        if (s < 0 || s > p.pista.total) continue;
        const [px, py] = enPista(p.pista, s);
        luz(p.sprite, px, py, 17 - k * 1.7, 1 - k * 0.14);
      }
    }

    if (gano) {
      const entra = suave(tramo(desde, 0, 0.4));
      for (const [i, hoja] of rayos.entries()) {
        g.save();
        g.translate(CX, CY);
        g.rotate((i ? -0.11 : 0.16) * t);
        g.globalAlpha = entra * (i ? 0.5 : 0.7) * (1 - calma * 0.35);
        const lado = grande * (i ? 1.25 : 1.5) * mezclar(0.4, 1, entra);
        g.drawImage(hoja, -lado / 2, -lado / 2, lado, lado);
        g.restore();
      }
    }

    g.save();
    g.translate(x, y);
    g.scale(escala, escala);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.beginPath();
    g.arc(0, 0, R * 1.17, 0, VUELTA);
    g.fillStyle = TINTA;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = gano ? "#35e6b4" : "#1637ee";
    g.stroke();
    const lado = R * 2.04;
    const poner = (hoja, a, alfa) => {
      if (alfa <= 0.01) return;
      g.save();
      g.rotate(a);
      g.globalAlpha = alfa;
      g.drawImage(hoja, -lado / 2, -lado / 2, lado, lado);
      g.restore();
    };
    const borroso = suave(tramo(veloz, 0.16, 0.5));
    if (borroso > 0) {
      poner(img.veloz, angulo, 1);
      for (let k = 1; k <= 4; k++) poner(img.veloz, angulo - k * PASO * 0.24, 0.5 - k * 0.07);
    }
    poner(img.rueda, angulo, 1 - borroso);
    if (calla || gano) {
      g.save();
      g.rotate(angulo + gajo * PASO - Math.PI / 2);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = gano ? 0.85 : calla * 0.55;
      g.beginPath();
      g.moveTo(R * 0.2, 0);
      g.arc(0, 0, R * 0.97, 0, PASO);
      g.closePath();
      g.fillStyle = casino ? "#ffb93e" : "#35e6b4";
      g.fill();
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    if (casino) pieza("lustre", 1.02);
    if (gano) {
      g.globalAlpha = 0.7 * suave(tramo(desde, 0.05, 0.4));
      g.beginPath();
      g.arc(0, 0, R * 1.05, 0, VUELTA);
      g.fillStyle = TINTA;
      g.fill();
      g.globalAlpha = 1;
    }
    if (casino) pieza("aro", 1.25);

    g.globalCompositeOperation = "lighter";
    const lleno = tramo(t, marcas.cuenta, marcas.giro - 0.1) * (LUCES / 2 + 1);
    for (let i = 0; i < LUCES; i++) {
      const a = (i / LUCES) * VUELTA - Math.PI / 2;
      const desdeArriba = Math.min(i, LUCES - i);
      let fuerza;
      if (gano) fuerza = 0.5 + 0.5 * Math.sin(t * 5.5 - desdeArriba * 0.55);
      else if (girado < 0) fuerza = LUCES / 2 - desdeArriba < lleno ? 0.95 : 0.14;
      else {
        fuerza = 0.12 + (1 - modulo((i / LUCES) * 4 - fase, 1)) ** 2.4;
        fuerza *= mezclar(1, Math.exp(-((desdeArriba / 5) ** 2)), tension) * (1 - calla);
        if (tension > 0.2 && desdeArriba < 2) fuerza = Math.max(fuerza, tension * (0.7 + pulso * 0.3));
      }
      const sprite = casino ? calido : gano ? fiesta[i % 2] : luces[Math.floor(i / 2) % luces.length];
      luz(sprite, Math.cos(a) * R * 1.09, Math.sin(a) * R * 1.09, R * (0.075 + fuerza * 0.05), 0.1 + fuerza * 0.9);
    }

    g.globalCompositeOperation = "source-over";
    if (!gano || desde < 0.5) {
      g.globalAlpha = gano ? 1 - desde * 2 : 1;
      if (casino) {
        pieza("torreta", 0.2);
        g.save();
        g.translate(0, -R * 1.13);
        g.rotate(aguja);
        g.drawImage(img.aguja, -R * 0.13, -R * 0.12, R * 0.26, R * 0.44);
        g.restore();
      } else agujaSencilla();
    }
    g.restore();

    if (tension > 0.01) {
      g.globalAlpha = tension * (0.8 + pulso * 0.2 + calla * 0.2);
      g.drawImage(vineta, 0, 0, W, H);
    }
    g.globalCompositeOperation = "lighter";
    for (const a of anillos) {
      if (a.t < 0) continue;
      const u = 1 - (1 - a.t / a.dura) ** 3;
      g.globalAlpha = (1 - a.t / a.dura) * 0.85;
      g.lineWidth = a.ancho * (1 - u * 0.7);
      g.strokeStyle = a.color;
      g.beginPath();
      g.arc(a.x, a.y, Math.max(1, a.hasta * u), 0, VUELTA);
      g.stroke();
    }
    for (const c of chispas) luz(c.sprite, c.x, c.y, c.tam * (0.55 + c.vida * 0.45), c.vida * 1.3);
    for (const b of brasas) luz(fiesta[0], b.x, b.y, b.tam, Math.min(1, b.vida * 1.6) * 0.7);
    if (destello > 0) {
      luz(auras.blanco, CX, CY, grande * 0.95, destello ** 1.4);
      g.globalAlpha = destello ** 2 * 0.45;
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, W, H);
    }
    papeles.pintar(g);
  };

  // Si el equipo no da abasto, baja la resolución y la cantidad de partículas.
  const aligerar = (espera) => {
    if (espera > 0.25) return;
    medido += espera;
    if (++medidos < 40) return;
    const media = medido / medidos;
    medidos = medido = 0;
    if (media > 0.036 ? calidad <= 0.5 : media < 0.024 || calidad < 1) return;
    calidad -= 0.25;
    abundancia *= 0.65;
    ajustar();
  };

  const preparar = () => {
    if (listo || !medidas || !img) return;
    listo = true;
    pintar(0);
    avisar("listo");
  };

  alPintar((_, reloj) => {
    if (inicio === null || !img || !medidas) return;
    const t = desdeInicio(reloj, inicio);
    const espera = Math.max(0, t - previo);
    previo = t;
    try {
      aligerar(espera);
      avanzar(t, Math.min(0.05, espera));
      pintar(t);
    } catch (error) {
      console.error(error);
      inicio = null;
      avisar("fallo");
    }
  });
  return {
    medir(nuevas) {
      medidas = nuevas;
      ajustar();
      if (inicio === null && img) pintar(0);
      preparar();
    },
    imagenes(nuevas) {
      img = nuevas;
      preparar();
    },
    empezar(hora) {
      inicio = hora;
    },
    cobrar(x, y) {
      soltar(46, x, y, { fuerza: [90, 460], sprites: [fiesta[0], fiesta[3], fiesta[1]], vida: [0.5, 1.1], peso: 500 });
    },
  };
};

// El confeti que pasa por delante de los textos va en otro lienzo.
export const escenaFrente = (lienzo, { nombre, fino }, alPintar) => {
  const ctx = lienzo.getContext("2d");
  const azar = aleatorio(`frente|${nombre}`);
  const papeles = papeleria(azar);
  const abundancia = (fino ? 1 : 0.8) * 0.16;
  let [W, H] = [0, 0];
  let inicio = null;
  let previo = 0;
  const canones = (cuantos, fuerza) => papeles.canones(Math.round(cuantos * abundancia), fuerza, W, H);
  const eventos = agenda([
    { t: marcas.premio, hacer: () => canones(72, [760, 1380]) },
    { t: marcas.premio + 1, hacer: () => canones(44, [680, 1240]) },
    { t: marcas.premio + 2.72, hacer: () => canones(26, [640, 1120]) },
  ]);

  alPintar((_, reloj) => {
    if (inicio === null) return;
    const t = desdeInicio(reloj, inicio);
    const dt = Math.min(0.05, Math.max(0, t - previo));
    previo = t;
    if (t < marcas.premio) return;
    eventos(t);
    if (t < marcas.premio + 4.6 && azar() < dt * 34 * abundancia) papeles.echar(azar() * W, -16, Math.PI / 2, 40 + azar() * 120);
    papeles.mover(dt, H);
    ctx.clearRect(0, 0, W, H);
    papeles.pintar(ctx);
  });
  return {
    medir(medidas) {
      ({ ancho: W, alto: H } = medidas);
      encuadrar(lienzo, ctx, medidas);
    },
    empezar(hora) {
      inicio = hora;
    },
  };
};
