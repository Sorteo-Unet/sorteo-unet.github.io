// Efectos de la propuesta: red neuronal, fuegos, nieve y movimiento con el scroll.
const $ = (selector) => document.querySelector(selector);
const quieto = document.documentElement.classList.contains("quieto");
// Algunos telefonos dicen tener mouse: por eso tambien cuenta una pantalla tactil pequena.
const telefono = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600;
const fino = !telefono && matchMedia("(hover: hover) and (pointer: fine)").matches;
document.documentElement.classList.toggle("tactil", !fino);
const azar = (min, max) => min + Math.random() * (max - min);
const limitar = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];
const VUELTA = Math.PI * 2;
const OSCURO = ["#ffffff", "#35e6b4", "#9db4ff"];
const CLARO = ["#1637ee", "#070c2b", "#12b98a"];

const pasos = $("#como-participar");
const premio = $("#premio");
const vivo = $("#en-vivo");
const cifra = $("#premio h2 b");
const disco = $(".ruleta__disco");
const orden = $("#orden");
const ORDENES = [
  "Encuentra el error antes que el profe",
  "Explícame este código como si fuera lunes",
  "Hazme la página de un sorteo",
  "Revisa mi proyecto, que es para mañana",
];

if (quieto) {
  orden.textContent = ORDENES[0];
} else {
  iniciar();
}

function iniciar() {
  const lienzo = Object.assign(document.createElement("canvas"), { className: "vida" });
  lienzo.setAttribute("aria-hidden", "true");
  document.body.append(lienzo);
  const ctx = lienzo.getContext("2d");
  const red = Object.assign(document.createElement("canvas"), { className: "red" });
  red.setAttribute("aria-hidden", "true");
  pasos.prepend(red);
  const tela = red.getContext("2d");

  let ancho = 0;
  let alto = 0;
  let altoRed = 0;
  let nodos = [];
  let copos = [];
  let chispas = [];
  let cohetes = [];
  let fugaz = null;
  let proxima = 4;
  const raton = { x: -999, y: -999 };

  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, fino ? 2 : 1.5);
    const cambio = innerWidth !== ancho;
    ancho = document.documentElement.clientWidth;
    alto = innerHeight;
    altoRed = pasos.offsetHeight;
    for (const [tablero, c, h] of [[lienzo, ctx, alto], [red, tela, altoRed]]) {
      tablero.width = Math.round(ancho * d);
      tablero.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
    }
    if (!cambio && nodos.length) return;
    nodos = Array.from({ length: Math.round(limitar((ancho * altoRed) / 21000, 18, 62)) }, () => ({
      x: azar(0, ancho), y: azar(0, altoRed), vx: azar(-14, 14), vy: azar(-14, 14), r: azar(2, 4.5),
    }));
    copos = Array.from({ length: Math.round(limitar(ancho / 14, 26, 90)) }, () => ({
      x: azar(0, ancho), y: azar(0, alto), r: azar(1, 3.6), v: azar(22, 70), f: azar(0, VUELTA),
    }));
  };

  const copoGrande = (x, y, r, giro) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = giro + (i * VUELTA) / 6;
      const px = Math.cos(a);
      const py = Math.sin(a);
      ctx.moveTo(x, y);
      ctx.lineTo(x + px * r, y + py * r);
      for (const lado of [-0.6, 0.6]) {
        ctx.moveTo(x + px * r * 0.58, y + py * r * 0.58);
        ctx.lineTo(x + px * r * 0.58 + Math.cos(a + lado) * r * 0.36, y + py * r * 0.58 + Math.sin(a + lado) * r * 0.36);
      }
    }
    ctx.stroke();
  };

  const estallar = (x, y, colores, fuerza = 1) => {
    const base = uno(colores);
    const cuantas = Math.round((fino ? 84 : 54) * fuerza);
    for (let i = 0; i < cuantas; i++) {
      const a = (i / cuantas) * VUELTA + azar(-0.05, 0.05);
      const v = azar(0.55, 1) * 330 * fuerza;
      chispas.push({ tipo: "chispa", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, ritmo: azar(0.65, 1.05), peso: 170, roce: 1.9, r: azar(1.4, 3), color: Math.random() < 0.7 ? base : uno(colores) });
    }
    for (let i = 0; i < 7; i++)
      chispas.push({ tipo: "copo", x, y, vx: azar(-130, 130), vy: azar(-150, 40), vida: 1, ritmo: 0.42, peso: 70, roce: 1.4, r: azar(8, 14), giro: azar(0, 3), color: base });
  };
  const lanzar = (x, y, colores) => cohetes.push({ x: x + azar(-50, 50), y: alto + 10, x1: x, y1: y, t: 0, dura: 0.65, colores });
  const rafaga = (colores) => [0.2, 0.52, 0.82].forEach((px, i) => setTimeout(() => lanzar(ancho * px, alto * azar(0.18, 0.38), colores), i * 330));

  const lanzarEn = (e) => lanzar(e.clientX, e.clientY, e.target.closest("#como-participar, #bases") ? CLARO : OSCURO);
  const ocupado = (e) => e.target.closest("a, button, summary, .arbol, .bombillo, .escena, .barra");
  if (fino) addEventListener("pointerdown", (e) => ocupado(e) || lanzarEn(e));
  else toques(lanzarEn, ocupado);

  if (fino) {
    addEventListener("pointermove", (e) => {
      raton.x = e.clientX;
      raton.y = e.clientY;
    }, { passive: true });
  }

  const vistos = new IntersectionObserver((entradas) => {
    for (const { isIntersecting, target } of entradas) {
      if (!isIntersecting) continue;
      vistos.unobserve(target);
      rafaga(OSCURO);
    }
  }, { threshold: 0.35 });
  // En telefonos los fuegos salen solo con los tres toques.
  if (fino) [$(".portada"), premio, $("#organizan")].forEach((zona) => zona && vistos.observe(zona));

  const mover = () => {
    const caja = cifra.getBoundingClientRect();
    const avance = limitar((alto * 0.98 - caja.top) / (alto * 0.5));
    cifra.textContent = `${Math.round(200 * (1 - (1 - avance) ** 2))} USD`;
    if (document.body.dataset.sorteo === "iniciado") disco.style.rotate = "";
    else disco.style.rotate = `${(scrollY * 0.22).toFixed(1)}deg`;
  };
  addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
  // Al empezar el sorteo se quita el giro del scroll, para que la aguja quede sobre el ganador.
  new MutationObserver(mover).observe(document.body, { attributes: true, attributeFilter: ["data-sorteo"] });

  const pintarRed = (dt) => {
    const caja = pasos.getBoundingClientRect();
    if (caja.bottom < 0 || caja.top > alto) return;
    const mx = raton.x;
    const my = raton.y - caja.top;
    tela.clearRect(0, 0, ancho, altoRed);
    for (const n of nodos) {
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      if (n.x < 0 || n.x > ancho) n.vx *= -1;
      if (n.y < 0 || n.y > altoRed) n.vy *= -1;
      n.x = limitar(n.x, 0, ancho);
      n.y = limitar(n.y, 0, altoRed);
    }
    tela.lineWidth = 1.4;
    tela.strokeStyle = tela.fillStyle = "#1637ee";
    const alcance = 170;
    for (let i = 0; i < nodos.length; i++) {
      const a = nodos[i];
      const cerca = limitar(1 - Math.hypot(a.x - mx, a.y - my) / 240);
      for (let j = i + 1; j < nodos.length; j++) {
        const b = nodos[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > alcance) continue;
        tela.globalAlpha = (1 - d / alcance) * (0.16 + cerca * 0.6);
        tela.beginPath();
        tela.moveTo(a.x, a.y);
        tela.lineTo(b.x, b.y);
        tela.stroke();
      }
      if (cerca) {
        tela.globalAlpha = cerca * 0.6;
        tela.beginPath();
        tela.moveTo(a.x, a.y);
        tela.lineTo(mx, my);
        tela.stroke();
      }
      tela.globalAlpha = 0.24 + cerca * 0.7;
      tela.beginPath();
      tela.arc(a.x, a.y, a.r * (1 + cerca), 0, VUELTA);
      tela.fill();
    }
  };

  const pintarNieve = (dt) => {
    const caja = vivo.getBoundingClientRect();
    if (caja.bottom < 0 || caja.top > alto) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, caja.top, ancho, caja.height);
    ctx.clip();
    ctx.fillStyle = "#fff";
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
    ctx.restore();
  };

  const pintarFugaz = (dt) => {
    proxima -= dt;
    if (proxima < 0 && !fugaz) {
      proxima = azar(6, 11);
      if (scrollY < alto * 0.6) fugaz = { x: ancho * azar(0.35, 0.7), y: alto * azar(0.08, 0.2), t: 0 };
    }
    if (!fugaz) return;
    fugaz.t += dt;
    const x = fugaz.x + fugaz.t * 760;
    const y = fugaz.y + fugaz.t * 250;
    const cola = ctx.createLinearGradient(x, y, x - 190, y - 62);
    cola.addColorStop(0, "#fff");
    cola.addColorStop(1, "#ffffff00");
    ctx.globalAlpha = limitar(1.1 - fugaz.t);
    ctx.strokeStyle = cola;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 190, y - 62);
    ctx.stroke();
    if (fugaz.t > 1.1) fugaz = null;
  };

  const pintarChispas = (dt) => {
    cohetes = cohetes.filter((c) => {
      c.t += dt / c.dura;
      const u = 1 - (1 - Math.min(1, c.t)) ** 2;
      const x = c.x + (c.x1 - c.x) * u;
      const y = c.y + (c.y1 - c.y) * u;
      chispas.push({ tipo: "chispa", x, y, vx: azar(-14, 14), vy: azar(20, 70), vida: 0.6, ritmo: 1.6, peso: 60, roce: 1, r: 2.2, color: c.colores[0] });
      if (c.t < 1) return true;
      estallar(c.x1, c.y1, c.colores);
      return false;
    });
    if (chispas.length > 700) chispas.splice(0, chispas.length - 700);
    chispas = chispas.filter((p) => (p.vida -= dt * p.ritmo) > 0);
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    for (const p of chispas) {
      const freno = Math.exp(-p.roce * dt);
      p.vx *= freno;
      p.vy = p.vy * freno + p.peso * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, p.vida * 1.8);
      ctx.fillStyle = ctx.strokeStyle = p.color;
      if (p.tipo === "copo") {
        p.giro += dt;
        copoGrande(p.x, p.y, p.r, p.giro);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, VUELTA);
        ctx.fill();
      }
    }
  };

  let previo = performance.now();
  const paso = (ahora) => {
    const dt = Math.min(0.05, (ahora - previo) / 1000);
    previo = ahora;
    // La escena del ganador ya ocupa toda la pantalla.
    if (!$(".escena")) {
      ctx.clearRect(0, 0, ancho, alto);
      pintarNieve(dt);
      pintarFugaz(dt);
      pintarChispas(dt);
      ctx.globalAlpha = 1;
      pintarRed(dt);
    }
    requestAnimationFrame(paso);
  };

  const escribir = async () => {
    const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));
    for (let i = 0; ; i = (i + 1) % ORDENES.length) {
      for (let n = 1; n <= ORDENES[i].length; n++) {
        orden.textContent = ORDENES[i].slice(0, n);
        await esperar(azar(28, 70));
      }
      await esperar(2300);
      for (let n = ORDENES[i].length; n >= 0; n -= 2) {
        orden.textContent = ORDENES[i].slice(0, n);
        await esperar(16);
      }
      await esperar(350);
    }
  };

  medir();
  mover();
  new ResizeObserver(medir).observe(pasos);
  addEventListener("resize", medir);
  requestAnimationFrame(paso);
  escribir();
}

// Tres toques seguidos con la pagina quieta; deslizar nunca cuenta como toque.
function toques(lanzarEn, ocupado) {
  const NECESARIOS = 3;
  const aviso = Object.assign(document.createElement("p"), { className: "aviso-toques", textContent: "Toca 3 veces seguidas y lanza fuegos artificiales" });
  aviso.setAttribute("aria-hidden", "true");
  document.body.append(aviso);
  let inicio = null;
  let seguidos = 0;
  let ultimo = 0;
  let movida = 0;
  let avisos = 0;
  let espera = 0;

  const ocultar = () => aviso.classList.remove("visible");
  const programar = () => {
    clearTimeout(espera);
    if (avisos >= 2) return;
    espera = setTimeout(() => {
      if ($(".escena")) return programar();
      avisos++;
      aviso.classList.add("visible");
      setTimeout(ocultar, 5000);
    }, 3500);
  };

  addEventListener("scroll", () => {
    movida = performance.now();
    seguidos = 0;
    ocultar();
    programar();
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    inicio = e.isPrimary && !ocupado(e) ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  });
  addEventListener("pointercancel", () => {
    inicio = null;
    seguidos = 0;
  });
  addEventListener("pointerup", (e) => {
    const ahora = performance.now();
    const toque = inicio && ahora - inicio.t < 350 && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 12 && inicio.t - movida > 250;
    inicio = null;
    if (!toque) return (seguidos = 0);
    seguidos = ahora - ultimo < 600 ? seguidos + 1 : 1;
    ultimo = ahora;
    if (seguidos < NECESARIOS) return;
    avisos = 2;
    clearTimeout(espera);
    ocultar();
    lanzarEn(e);
  });
  programar();
}
