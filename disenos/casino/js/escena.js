import { probar, programar } from "./sonido.js?v=19";

const VUELTA = Math.PI * 2;
const GAJOS = 24;
const PASO = VUELTA / GAJOS;
const LUCES = 48;
const VUELTAS = 8;
const DENTRO = 0.85;
const MONTO = 200;
const TONOS = ["#9db4ff", "#9db4ff", "#35e6b4", "#35e6b4", "#ffffff", "#9db4ff"];
const FONDOS = ["#1637ee", "#0d1f9c", "#1637ee", "#0d1f9c", "#1637ee", "#0d1f9c"];
const FIESTA = ["#35e6b4", "#ffffff", "#9db4ff", "#35e6b4", "#ffffff", "#9db4ff"];
const DURACION = { entrada: 0.75, cuenta: 2.7, giro: 8.8, silencio: 0.6, premio: 7, salida: 0.55 };

const marcas = {};
marcas.fin = Object.entries(DURACION).reduce((suma, [fase, segundos]) => {
  marcas[fase] = suma;
  return suma + segundos;
}, 0);

const limitar = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const mezclar = (a, b, u) => a + (b - a) * u;
const suave = (u) => u * u * (3 - 2 * u);
const tramo = (t, desde, hasta) => limitar((t - desde) / (hasta - desde));
const modulo = (n, m) => ((n % m) + m) % m;
const elastico = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 2 ** (-9 * u) * Math.sin((u * 9 - 0.75) * (VUELTA / 3)) + 1);

const aleatorio = (texto) => {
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
const planear = ({ puesto, nombre, corto, nombres }) => {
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

const lienzo = (ancho, alto) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(ancho)), height: Math.max(1, Math.round(alto)) });

const brillo = (color, nucleo = true, radio = 64) => {
  const hoja = lienzo(radio * 2, radio * 2);
  const g = hoja.getContext("2d");
  const d = g.createRadialGradient(radio, radio, 0, radio, radio, radio);
  if (nucleo) {
    d.addColorStop(0, "#ffffff");
    d.addColorStop(0.15, `${color}ee`);
    d.addColorStop(0.4, `${color}4d`);
  } else {
    d.addColorStop(0, `${color}cc`);
    d.addColorStop(0.5, `${color}40`);
  }
  d.addColorStop(1, `${color}00`);
  g.fillStyle = d;
  g.fillRect(0, 0, radio * 2, radio * 2);
  return hoja;
};

const estrella = (g, x, y, mayor, menor) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? menor : mayor;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
};

const PIEZAS = Object.fromEntries(
  ["disco", "lustre", "aro", "torreta", "aguja"].map((nombre) => {
    const imagen = new Image();
    imagen.src = new URL(`../img/ruleta/${nombre}.webp`, import.meta.url).href;
    return [nombre, imagen];
  })
);
const cargadas = Promise.allSettled(Object.values(PIEZAS).map((imagen) => imagen.decode()));
const hayPiezas = () => Object.values(PIEZAS).every((imagen) => imagen.complete && imagen.naturalWidth);

const dibujarCasino = (rotulos, radio, conNombres) => {
  const lado = Math.ceil(radio * 2.04);
  const hoja = lienzo(lado, lado);
  const g = hoja.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(PIEZAS.disco, 0, 0, lado, lado);
  if (!conNombres) return hoja;
  g.translate(lado / 2, lado / 2);
  g.font = `700 ${radio * 0.076}px "Instrument Sans", system-ui, sans-serif`;
  g.textAlign = "right";
  g.textBaseline = "middle";
  g.fillStyle = "#fff8e6";
  g.shadowColor = "rgba(0, 0, 0, 0.75)";
  g.shadowBlur = radio * 0.012;
  g.shadowOffsetY = radio * 0.004;
  rotulos.forEach((rotulo, i) => {
    g.save();
    g.rotate((i + 0.5) * PASO - Math.PI / 2);
    g.fillText(rotulo.length > 13 ? `${rotulo.slice(0, 12)}…` : rotulo, radio * 0.9, 0);
    g.restore();
  });
  return hoja;
};

const dibujarRueda = (rotulos, radio, conNombres) => {
  // Si las imagenes no cargan, la ruleta sencilla mantiene el sorteo en marcha.
  if (hayPiezas()) return dibujarCasino(rotulos, radio, conNombres);
  const lado = Math.ceil(radio * 2.04);
  const hoja = lienzo(lado, lado);
  const g = hoja.getContext("2d");
  g.translate(lado / 2, lado / 2);
  rotulos.forEach((rotulo, i) => {
    const a = i * PASO - Math.PI / 2;
    const relleno = g.createRadialGradient(0, 0, radio * 0.16, 0, 0, radio);
    relleno.addColorStop(0, "#070c2b");
    relleno.addColorStop(0.62, FONDOS[i % FONDOS.length]);
    relleno.addColorStop(1, FONDOS[i % FONDOS.length]);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, radio * 0.97, a, a + PASO);
    g.closePath();
    g.fillStyle = relleno;
    g.fill();
    g.beginPath();
    g.arc(0, 0, radio * 0.945, a + 0.014, a + PASO - 0.014);
    g.lineWidth = radio * 0.05;
    g.strokeStyle = TONOS[i % TONOS.length];
    g.stroke();
    g.beginPath();
    g.moveTo(Math.cos(a) * radio * 0.2, Math.sin(a) * radio * 0.2);
    g.lineTo(Math.cos(a) * radio * 0.92, Math.sin(a) * radio * 0.92);
    g.lineWidth = radio * 0.007;
    g.strokeStyle = "rgba(200, 220, 255, 0.24)";
    g.stroke();
    if (!conNombres) return;
    g.save();
    g.rotate(a + PASO / 2);
    g.font = `700 ${radio * 0.072}px Inter, system-ui, sans-serif`;
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    g.fillText(rotulo.length > 13 ? `${rotulo.slice(0, 12)}…` : rotulo, radio * 0.885, 0);
    g.restore();
  });
  for (let i = 0; i < GAJOS; i++) {
    const a = i * PASO - Math.PI / 2;
    g.beginPath();
    g.arc(Math.cos(a) * radio * 0.978, Math.sin(a) * radio * 0.978, radio * 0.017, 0, VUELTA);
    g.fillStyle = "#ffffff";
    g.fill();
  }
  return hoja;
};

const dibujarRayos = (color, cuantos) => {
  const lado = 900;
  const hoja = lienzo(lado, lado);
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

const PLANTILLA = `
<canvas class="escena__fondo"></canvas>
<p class="escena__cuenta" aria-hidden="true"></p>
<div class="escena__visor" aria-hidden="true"></div>
<p class="escena__frase" aria-hidden="true"></p>
<div class="escena__premio">
  <p class="escena__lema">¡Tenemos ganador!</p>
  <p class="escena__nombre"></p>
  <p class="escena__vale"><span>Créditos para Devin Max</span><b>0 USD</b></p>
  <p class="escena__felicidad"></p>
</div>
<canvas class="escena__frente"></canvas>
<header class="escena__cabeza"><p></p><ol></ol></header>
<button class="escena__boton escena__boton--sonido" type="button" aria-label="Sonido" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="escena__ondas" d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.4a8 8 0 0 1 0 11.2"/><path class="escena__tachado" d="m16 9.5 5 5M21 9.5l-5 5"/></svg></button>
<button class="escena__boton escena__boton--cerrar" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;

let audio = null;
let actual = null;

const sonar = () => {
  const ctx = audio;
  const escena = actual;
  if (!ctx) return;
  // El navegador puede haber pausado el audio (pantalla bloqueada, otra pestaña): se programa al reanudarlo.
  ctx.resume().then(() => {
    if (audio !== ctx || actual !== escena) return;
    if (escena) escena.callar = programar(ctx, escena.plan, ctx.currentTime + 0.05 - (performance.now() - escena.inicio) / 1000);
    else probar(ctx);
  });
};

// Tiene que llamarse desde un toque: los navegadores no dejan sonar nada antes.
export const alternarSonido = () => {
  if (audio) {
    audio.close();
    audio = null;
    if (actual) actual.callar = null;
  } else {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    audio = new Contexto();
    sonar();
  }
  document.dispatchEvent(new CustomEvent("sorteo:sonido", { detail: Boolean(audio) }));
};

const mostrar = ({ puesto, total, nombre, corto, nombres, origen, ensayo = false, practica = "" }) =>
  new Promise((resolver) => {
    const plan = planear({ puesto, nombre, corto, nombres });
    const { gajo, rotulos, avance, cruces, rapidez, latidos, conteo } = plan;
    const azar = aleatorio(`chispas|${nombre}`);
    const entre = (min, max) => min + azar() * (max - min);
    const uno = (lista) => lista[Math.floor(azar() * lista.length)];

    const capa = document.createElement("section");
    capa.className = "escena";
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-label", "Sorteo en vivo");
    capa.innerHTML = PLANTILLA;
    const $ = (selector) => capa.querySelector(selector);
    const cuenta = $(".escena__cuenta");
    const visor = $(".escena__visor");
    const frase = $(".escena__frase");
    const monto = $(".escena__vale b");
    const letrero = $(".escena__nombre");
    const botonSonido = $(".escena__boton--sonido");
    const g = $(".escena__fondo").getContext("2d");
    const h = $(".escena__frente").getContext("2d");

    $(".escena__cabeza p").textContent = `Ganador ${puesto} de ${total}`;
    const puestos = Array.from({ length: total }, (_, i) => {
      const luz = document.createElement("li");
      luz.classList.toggle("lleno", i < puesto - 1);
      $(".escena__cabeza ol").append(luz);
      return luz;
    });
    let indice = 0;
    nombre.split(" ").forEach((palabra, i) => {
      if (i) letrero.append(" ");
      const grupo = document.createElement("span");
      grupo.className = "escena__palabra";
      for (const caracter of palabra.toUpperCase()) {
        const letra = document.createElement("span");
        letra.className = "escena__letra";
        letra.dataset.letra = letra.textContent = caracter;
        letra.style.setProperty("--i", indice++);
        grupo.append(letra);
      }
      letrero.append(grupo);
    });
    letrero.setAttribute("aria-label", nombre);
    $(".escena__felicidad").textContent = `¡Felicidades, ${nombre.split(" ")[0]}! Toda la UNET celebra contigo.`;
    if (practica) {
      $(".escena__cabeza").hidden = true;
      $(".escena__lema").textContent = "Te salió";
      $(".escena__vale").hidden = true;
      $(".escena__felicidad").textContent = practica;
    }
    if (ensayo || practica) {
      const aviso = document.createElement("p");
      aviso.className = "escena__ensayo";
      aviso.textContent = practica ? "Giro de práctica, no cuenta para el sorteo" : "Ensayo · nombres inventados";
      capa.append(aviso);
    }

    const auras = { azul: brillo("#1637ee", false), violeta: brillo("#9db4ff", false), rojo: brillo("#9db4ff", false), rosa: brillo("#9db4ff", false), oro: brillo("#35e6b4", false), blanco: brillo("#ffffff") };
    const casino = hayPiezas();
    const calido = brillo("#ffb54a");
    const pieza = (nombre, medio) => g.drawImage(PIEZAS[nombre], -R * medio, -R * medio, R * medio * 2, R * medio * 2);
    const luces = TONOS.map((tono) => brillo(tono));
    const fiesta = FIESTA.map((tono) => brillo(tono));
    const rayos = [dibujarRayos("#35e6b4", 14), dibujarRayos("#9db4ff", 9)];
    const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let abundancia = fino ? 1 : 0.8;
    let calidad = 1;

    let W = 0;
    let H = 0;
    let R = 0;
    let CX = 0;
    let CY = 0;
    let rueda = null;
    let ruedaVeloz = null;
    let vineta = null;
    let pistas = [];
    let capaPistas = null;

    const ajustar = () => {
      const densidad = Math.max(0.75, Math.min(devicePixelRatio || 1, fino ? 2 : 1.75) * calidad);
      W = innerWidth;
      H = innerHeight;
      R = Math.min(W * 0.4, H * (H >= W ? 0.29 : 0.27));
      CX = W / 2;
      CY = H * (H >= W ? 0.42 : 0.45);
      for (const ctx of [g, h]) {
        ctx.canvas.width = Math.round(W * densidad);
        ctx.canvas.height = Math.round(H * densidad);
        ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
      }
      capa.style.setProperty("--cy", `${CY}px`);
      capa.style.setProperty("--vy", `${Math.min(CY + R * 1.16 + 26, H - (H < 520 ? 62 : 120))}px`);
      rueda = dibujarRueda(rotulos, Math.min(760, R * densidad * 1.5), true);
      ruedaVeloz = dibujarRueda(rotulos, R * densidad, false);

      g.font = '900 100px "Anybody", sans-serif';
      const anchos = nombre.toUpperCase().split(" ").map((palabra) => g.measureText(palabra).width / 100);
      const espacio = g.measureText(" ").width / 100;
      const lineas = (cuerpo) => {
        let cuantas = 1;
        let x = 0;
        for (const ancho of anchos) {
          if (x && (x + espacio + ancho) * cuerpo > W - 44) {
            cuantas++;
            x = ancho;
          } else x += (x ? espacio : 0) + ancho;
        }
        return cuantas;
      };
      let cuerpo = Math.min(W * 0.17, H * 0.13, 116, (W - 44) / Math.max(...anchos));
      while (cuerpo > 16 && lineas(cuerpo) * cuerpo * 1.1 > H * (H >= W ? 0.34 : 0.3)) cuerpo -= 1;
      letrero.style.fontSize = `${cuerpo}px`;

      vineta = lienzo(256, 256);
      const v = vineta.getContext("2d");
      const d = v.createRadialGradient(128, 118, 40, 128, 128, 182);
      d.addColorStop(0, "rgba(2, 3, 9, 0)");
      d.addColorStop(0.55, "rgba(2, 3, 9, 0.55)");
      d.addColorStop(1, "rgba(2, 3, 9, 0.98)");
      v.fillStyle = d;
      v.fillRect(0, 0, 256, 256);

      pistas = [];
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const grados of [20, 44, 67]) {
            const a = (grados * Math.PI) / 180;
            const x1 = CX + sx * Math.sin(a) * R * 1.2;
            const y1 = CY + sy * Math.cos(a) * R * 1.2;
            const parado = H >= W;
            const q = parado ? limitar(W / 2 - 12 - Math.abs(x1 - CX), 0, 42) : limitar(H / 2 - 12 - Math.abs(y1 - CY), 0, 58);
            const x2 = x1 + sx * q;
            const y2 = y1 + sy * q;
            const puntos = [parado ? [x2, sy < 0 ? -14 : H + 14] : [sx < 0 ? -14 : W + 14, y2], [x2, y2], [x1, y1]];
            const largos = [0];
            for (let i = 1; i < puntos.length; i++) largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
            pistas.push({ puntos, largos, total: largos[largos.length - 1] });
          }
        }
      }
      capaPistas = lienzo(W * densidad, H * densidad);
      const p = capaPistas.getContext("2d");
      p.scale(densidad, densidad);
      p.lineWidth = 2;
      p.lineJoin = "round";
      p.strokeStyle = "#9db4ff";
      p.fillStyle = "#9db4ff";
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
    let confeti = [];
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
    let ultimoRotulo = -1;
    let gano = false;

    const recorrer = (sprite, sentido, tiempo) => {
      for (const pista of pistas) pulsos.push({ pista, s: sentido > 0 ? 0 : pista.total, v: (sentido * pista.total) / (tiempo * entre(0.85, 1.1)), sprite });
    };
    const soltar = (cuantas, x, y, { fuerza, sprites = fiesta, vida = [0.6, 1.3], peso = 420, roce = 1.7, tam = [5, 15], abanico = [0, VUELTA] }) => {
      for (let i = 0; i < cuantas * abundancia; i++) {
        const a = entre(...abanico);
        const v = entre(...fuerza);
        chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, ritmo: 1 / entre(...vida), peso, roce, tam: entre(...tam), sprite: uno(sprites) });
      }
    };
    const papelillo = (x, y, angulo, fuerza) =>
      confeti.push({
        x,
        y,
        vx: Math.cos(angulo) * fuerza,
        vy: Math.sin(angulo) * fuerza,
        giro: entre(0, VUELTA),
        vuelta: entre(-7, 7),
        fase: entre(0, VUELTA),
        ancho: entre(7, 13),
        alto: entre(9, 17),
        color: uno(FIESTA),
        cerca: azar() < 0.16,
      });
    const canones = (cuantos, fuerza) => {
      const n = Math.round(cuantos * abundancia);
      for (let i = 0; i < n; i++) {
        papelillo(-8, H * 0.94, entre(-1.36, -0.82), entre(...fuerza) * (H / 844));
        papelillo(W + 8, H * 0.94, Math.PI + entre(0.82, 1.36), entre(...fuerza) * (H / 844));
      }
    };
    const fuego = (px, py, sprites) => {
      const x = W * px;
      const y = H * py;
      soltar(64, x, y, { fuerza: [60, 330], sprites, vida: [0.8, 1.5], peso: 190, roce: 1.5, tam: [5, 12] });
      anillos.push({ x, y, t: 0, dura: 0.5, hasta: R * 0.8, ancho: 5, color: "#ffffff" });
    };

    const decir = (texto) => {
      frase.textContent = texto;
      frase.classList.remove("dicha");
      void frase.offsetWidth;
      frase.classList.toggle("dicha", Boolean(texto));
    };

    const eventos = [
      { t: marcas.giro + 0.5, hacer: () => decir("¡Allá va!") },
      { t: marcas.giro + 3.4, hacer: () => decir("¿Quién será?") },
      { t: marcas.silencio - 2.6, hacer: () => decir("Ya casi…") },
      { t: marcas.silencio - 0.55, hacer: () => decir("") },
      { t: marcas.silencio, hacer: () => visor.classList.add("elegido") },
      ...[0, 1, 2].map((i) => ({
        t: marcas.cuenta + i * 0.9,
        hacer: () => {
          cuenta.textContent = 3 - i;
          recorrer(luces[[4, 0, 2][i]], 1, 0.72);
          golpe = 1;
          anillos.push({ x: CX, y: CY, t: 0, dura: 0.7, hasta: R * 1.9, ancho: 5, color: "#ffffff" });
        },
      })),
      {
        t: marcas.giro,
        hacer: () => {
          cuenta.style.opacity = 0;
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
        hacer: () => {
          gano = true;
          capa.classList.add("gano");
          visor.style.opacity = 0;
          destello = 1;
          sacudida = 1;
          encendido = 1;
          recorrer(fiesta[0], -1, 0.6);
          for (const [i, color] of ["#ffffff", "#35e6b4", "#35e6b4"].entries()) anillos.push({ x: CX, y: CY, t: -i * 0.1, dura: 0.9, hasta: Math.max(W, H) * 0.8, ancho: 16 - i * 4, color });
          soltar(170, CX, CY, { fuerza: [160, 980], vida: [0.8, 1.9], peso: 320, roce: 2.1, tam: [6, 19] });
          canones(72, [760, 1380]);
          navigator.vibrate?.([60, 40, 60, 40, 220]);
        },
      },
      {
        t: marcas.premio + 0.35,
        siempre: true,
        hacer: () => puestos[puesto - 1]?.classList.add("lleno", "nuevo"),
      },
      { t: marcas.premio + 0.75, hacer: () => fuego(0.2, 0.17, [fiesta[2], fiesta[1]]) },
      { t: marcas.premio + 1.0, hacer: () => canones(44, [680, 1240]) },
      { t: marcas.premio + 1.25, hacer: () => fuego(0.82, 0.14, [fiesta[3], fiesta[1]]) },
      { t: marcas.premio + 1.8, hacer: () => fuego(0.5, 0.1, [fiesta[4], fiesta[5], fiesta[1]]) },
      {
        t: marcas.premio + 2.72,
        siempre: true,
        hacer: () => {
          monto.textContent = `${MONTO} USD`;
          monto.classList.add("lleno");
          const caja = monto.getBoundingClientRect();
          soltar(46, caja.left + caja.width / 2, caja.top + caja.height / 2, { fuerza: [90, 460], sprites: [fiesta[0], fiesta[3], fiesta[1]], vida: [0.5, 1.1], peso: 500 });
          canones(26, [640, 1120]);
        },
      },
    ].sort((a, b) => a.t - b.t);

    const avanzar = (t, dt) => {
      while (eventos.length && eventos[0].t <= t) {
        const evento = eventos.shift();
        if (evento.siempre || t - evento.t < 0.5) evento.hacer();
      }
      destello = Math.max(0, destello - dt * 1.9);
      sacudida = Math.max(0, sacudida - dt * 1.7);
      pulso *= Math.exp(-dt * 3.4);
      golpe *= Math.exp(-dt * 6);
      encendido = Math.max(0, encendido - dt * 0.55);

      const girado = t - marcas.giro;
      const veloz = rapidez(girado);
      fase += dt * (0.35 + veloz * 2.6);
      while (siguiente < cruces.length && cruces[siguiente].t <= girado) siguiente++;
      const actualGajo = siguiente ? cruces[siguiente - 1].gajo : GAJOS - 1;
      if (girado > 0 && !gano && actualGajo !== ultimoRotulo) {
        ultimoRotulo = actualGajo;
        visor.textContent = rotulos[actualGajo];
        visor.style.setProperty("--tono", TONOS[actualGajo % TONOS.length]);
        golpe = Math.max(golpe, 0.35 + (1 - veloz) * 0.65);
        if (veloz < 0.12) navigator.vibrate?.(12);
      }
      const resto = modulo(avance(girado) / PASO, 1);
      const meta = girado > 0 && !gano ? -0.5 * suave(tramo(resto, 0.62, 1)) * (veloz > 0.35 ? 0.6 : 1) : 0;
      agujaV += ((meta - aguja) * 1500 - agujaV * 34) * dt;
      aguja += agujaV * dt;

      if (girado > 0.2 && veloz > 0.45) {
        const a = entre(0, VUELTA);
        chispas.push({
          x: CX + Math.cos(a) * R * 1.12,
          y: CY + Math.sin(a) * R * 1.12,
          vx: -Math.sin(a) * R * 2.6 * veloz + Math.cos(a) * 60,
          vy: Math.cos(a) * R * 2.6 * veloz + Math.sin(a) * 60,
          vida: 1,
          ritmo: 2.4,
          peso: 0,
          roce: 1.4,
          tam: entre(4, 9),
          sprite: uno(luces),
        });
      }
      if (gano && t < marcas.premio + 4.6 && azar() < dt * 34 * abundancia) papelillo(entre(0, W), -16, Math.PI / 2, entre(40, 160));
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
      confeti = confeti.filter((c) => c.y < H + 30);
      for (const c of confeti) {
        const freno = Math.exp(-1.25 * dt);
        c.vx *= freno;
        c.vy = c.vy * freno + 620 * dt;
        if (c.vy > 190) c.vy = mezclar(c.vy, 190, 0.08);
        c.fase += dt * 5;
        c.x += (c.vx + Math.sin(c.fase * 0.7) * 34) * dt;
        c.y += c.vy * dt;
        c.giro += c.vuelta * dt;
      }
      brasas = brasas.filter((b) => (b.vida -= dt * 0.22) > 0);
      for (const b of brasas) {
        b.fase += dt;
        b.y -= b.v * dt;
        b.x += Math.sin(b.fase) * 12 * dt;
      }
      anillos = anillos.filter((a) => (a.t += dt) < a.dura);
    };

    const luz = (ctx, sprite, x, y, tam, alfa) => {
      if (alfa <= 0.004) return;
      ctx.globalAlpha = Math.min(1, alfa);
      ctx.drawImage(sprite, x - tam, y - tam, tam * 2, tam * 2);
    };

    const pintar = (t) => {
      const abre = suave(tramo(t, 0, 0.72));
      const girado = t - marcas.giro;
      const veloz = rapidez(girado);
      const desde = t - marcas.premio;
      const tension = gano ? 1 - suave(tramo(desde, 0, 0.14)) : suave(tramo(t, marcas.silencio - 3.7, marcas.silencio - 0.8));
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
      g.fillStyle = gano ? "#070c2b" : "#070c2b";
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      luz(g, auras.azul, CX, CY, grande * 0.62, (gano ? 0.35 : 0.75 - tension * 0.65) * abre * (1 - calla));
      luz(g, auras.violeta, CX, CY, grande * 0.55, veloz * 0.6);
      luz(g, auras.rojo, CX, CY, grande * (0.5 + pulso * 0.1), tension * (0.3 + pulso * 0.42) * (1 - calla));
      if (gano) {
        const respira = Math.sin(t * 1.7) * 0.06 * calma;
        luz(g, auras.violeta, CX, CY, grande * 0.85, 0.8);
        luz(g, auras.rosa, CX, H * 0.98, grande * 0.62, 0.5 - calma * 0.2);
        luz(g, auras.oro, CX, CY, grande * (0.44 + respira * 0.3), 0.7 + 0.3 * Math.exp(-desde * 2) + respira);
      }

      g.globalAlpha = (0.16 + encendido * 0.75) * abre * (1 - tension * 0.7);
      g.drawImage(capaPistas, 0, 0, W, H);
      for (const p of pulsos) {
        for (let k = 0; k < 7; k++) {
          const s = p.s - Math.sign(p.v) * k * 9;
          if (s < 0 || s > p.pista.total) continue;
          const [px, py] = enPista(p.pista, s);
          luz(g, p.sprite, px, py, 17 - k * 1.7, 1 - k * 0.14);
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
      g.fillStyle = "#070c2b";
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
        poner(ruedaVeloz, angulo, 1);
        for (let k = 1; k <= 4; k++) poner(ruedaVeloz, angulo - k * PASO * 0.24, 0.5 - k * 0.07);
      }
      poner(rueda, angulo, 1 - borroso);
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
        g.fillStyle = "#070c2b";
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
        luz(g, sprite, Math.cos(a) * R * 1.09, Math.sin(a) * R * 1.09, R * (0.075 + fuerza * 0.05), 0.1 + fuerza * 0.9);
      }

      g.globalCompositeOperation = "source-over";
      g.globalAlpha = gano ? Math.max(0, 1 - desde * 2) : 1;
      if (casino && (!gano || desde < 0.5)) {
        pieza("torreta", 0.2);
        g.save();
        g.translate(0, -R * 1.13);
        g.rotate(aguja);
        g.drawImage(PIEZAS.aguja, -R * 0.13, -R * 0.12, R * 0.26, R * 0.44);
        g.restore();
      } else if (!gano || desde < 0.5) {
        g.beginPath();
        g.arc(0, 0, R * 0.19 * (1 + golpe * 0.07), 0, VUELTA);
        g.fillStyle = "#070c2b";
        g.fill();
        g.lineWidth = R * 0.016;
        g.strokeStyle = "#35e6b4";
        g.stroke();
        estrella(g, 0, 0, R * 0.115 * (1 + golpe * 0.12), R * 0.05);
        g.fillStyle = "#35e6b4";
        g.fill();
        g.save();
        g.translate(0, -R * 1.2);
        g.rotate(aguja);
        g.beginPath();
        g.moveTo(0, R * 0.27);
        g.lineTo(-R * 0.085, 0);
        g.arc(0, 0, R * 0.085, Math.PI, 0);
        g.closePath();
        g.fillStyle = "#ffffff";
        g.shadowColor = "#35e6b4";
        g.shadowBlur = 22;
        g.fill();
        g.shadowBlur = 0;
        g.lineWidth = R * 0.014;
        g.strokeStyle = "#35e6b4";
        g.stroke();
        g.restore();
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
      for (const c of chispas) luz(g, c.sprite, c.x, c.y, c.tam * (0.55 + c.vida * 0.45), c.vida * 1.3);
      for (const b of brasas) luz(g, fiesta[0], b.x, b.y, b.tam, Math.min(1, b.vida * 1.6) * 0.7);
      if (destello > 0) {
        luz(g, auras.blanco, CX, CY, grande * 0.95, destello ** 1.4);
        g.globalAlpha = destello ** 2 * 0.45;
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, W, H);
      }

      h.clearRect(0, 0, W, H);
      for (const c of confeti) {
        const ctx = c.cerca ? h : g;
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.giro);
        ctx.scale(1, Math.cos(c.fase));
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.ancho / 2, -c.alto / 2, c.ancho, c.alto);
        ctx.restore();
      }

      const contado = t - marcas.cuenta;
      if (contado >= 0 && girado < 0) {
        const u = (contado % 0.9) / 0.9;
        const crece = u < 0.22 ? mezclar(2.1, 0.94, 1 - (1 - u / 0.22) ** 3) : mezclar(0.94, 1.04, (u - 0.22) / 0.78);
        cuenta.style.transform = `translate(-50%, -50%) scale(${crece.toFixed(3)})`;
        cuenta.style.opacity = (Math.min(1, u * 9) * (1 - suave(tramo(u, 0.74, 1)))).toFixed(3);
      }
      if (girado > 0 && !gano) {
        const aparece = suave(tramo(girado, 0.05, 0.45));
        visor.style.opacity = aparece.toFixed(3);
        visor.style.transform = `translate(-50%, ${((1 - aparece) * 26).toFixed(1)}px) scale(${(1 + tension * 0.1 + golpe * 0.05).toFixed(3)})`;
      }
      if (desde > 1.5 && desde < 2.72) monto.textContent = `${Math.round(MONTO * tramo(desde, 1.55, 2.7) ** 0.588)} USD`;

      const sale = suave(tramo(t, marcas.salida, marcas.fin));
      capa.style.opacity = (Math.min(1, t * 7) * (1 - sale)).toFixed(3);
      capa.style.transform = sale ? `scale(${(1 + sale * 0.06).toFixed(3)})` : "";
    };

    const inicio = performance.now();
    const enfocado = document.activeElement;
    let previo = 0;
    let cuadro = 0;
    let medidos = 0;
    let medido = 0;
    // Si el teléfono no da abasto, baja la resolución y la cantidad de partículas.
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
    // Si el navegador deja de dibujar, la escena se cierra igual y el ganador queda a la vista.
    let limite = 0;
    const terminar = () => {
      clearTimeout(limite);
      cancelAnimationFrame(cuadro);
      removeEventListener("resize", ajustar);
      removeEventListener("keydown", tecla);
      capa.remove();
      actual?.callar?.();
      actual = null;
      enfocado?.focus?.({ preventScroll: true });
      resolver();
    };
    const tecla = (evento) => evento.key === "Escape" && terminar();
    const paso = (ahora) => {
      const t = Math.max(0, (ahora - inicio) / 1000);
      const espera = t - previo;
      previo = t;
      if (t >= marcas.fin) return terminar();
      try {
        aligerar(espera);
        avanzar(t, Math.min(0.05, espera));
        pintar(t);
      } catch (error) {
        console.error(error);
        return terminar();
      }
      cuadro = requestAnimationFrame(paso);
    };

    ajustar();
    actual = { plan, inicio };
    const reflejar = () => botonSonido.setAttribute("aria-pressed", String(Boolean(audio)));
    reflejar();
    botonSonido.addEventListener("click", () => {
      alternarSonido();
      reflejar();
    });
    $(".escena__boton--cerrar").addEventListener("click", terminar);
    addEventListener("resize", ajustar);
    addEventListener("keydown", tecla);
    capa.tabIndex = -1;
    document.body.append(capa);
    capa.focus({ preventScroll: true });
    limite = setTimeout(terminar, (marcas.fin + 1.5) * 1000);
    sonar();
    cuadro = requestAnimationFrame(paso);
  });

export const presentar = async (opciones) => {
  await Promise.race([cargadas, new Promise((listo) => setTimeout(listo, 2500))]);
  return mostrar(opciones);
};
