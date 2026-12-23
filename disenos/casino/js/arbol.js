import { montar } from "./lienzos.js?v=24";

// Árbol de la portada: prepara el lienzo, la placa y el chip, y le avisa al motor de los toques y del scroll.
const caja = document.querySelector("#arbol");
if (caja) plantar(caja);

function dibujarPlaca() {
  const L = 1024;
  const hoja = Object.assign(document.createElement("canvas"), { width: L, height: L });
  const g = hoja.getContext("2d");
  let s = 77;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#000";
  g.fillRect(0, 0, L, L);
  g.translate(L / 2, L / 2);
  g.lineCap = "round";
  // Rojo: hay pista. Verde: distancia al chip, para que los pulsos la recorran. Azul: textos y bordes.
  const PISTAS = 60;
  for (let i = 0; i < PISTAS; i++) {
    const a = (i / PISTAS) * Math.PI * 2;
    const llega = 0.5 + azar() * 0.24;
    const quiebra = 0.3 + azar() * 0.12;
    const giro = (azar() - 0.5) * 0.22;
    const puntos = [[0.26, a], [quiebra, a], [quiebra + 0.09, a + giro], [llega, a + giro]].map(([r, b]) => [Math.cos(b) * r * L * 0.5, Math.sin(b) * r * L * 0.5]);
    const pasos = 26;
    g.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < pasos; j++) {
        const [u, v] = [j / pasos, (j + 1) / pasos];
        const mezcla = (x) => puntos[k].map((c, e) => c + (puntos[k + 1][e] - c) * x);
        const d = (k + u) / 3;
        g.strokeStyle = `rgb(255, ${Math.round(d * 255)}, 0)`;
        g.beginPath();
        g.moveTo(...mezcla(u));
        g.lineTo(...mezcla(v));
        g.stroke();
      }
    }
    g.fillStyle = "rgb(255, 255, 0)";
    g.beginPath();
    g.arc(...puntos[3], 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#000";
    g.beginPath();
    g.arc(...puntos[3], 4, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgb(0, 0, 150)";
  g.lineWidth = 3;
  for (const r of [0.775, 0.975]) {
    g.beginPath();
    g.arc(0, 0, r * L * 0.5, 0, Math.PI * 2);
    g.stroke();
  }
  const texto = "SORTEO DE NAVIDAD  ✦  UNET  ✦  DEVIN MAX  ✦  ".repeat(2);
  g.fillStyle = "rgb(0, 0, 255)";
  g.font = '900 62px "Anybody", sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  const letras = [...texto];
  const anchos = letras.map((c) => g.measureText(c).width + 3);
  const total = anchos.reduce((x, y) => x + y, 0);
  let recorrido = 0;
  letras.forEach((c, i) => {
    const a = ((recorrido + anchos[i] / 2) / total) * Math.PI * 2;
    recorrido += anchos[i];
    g.save();
    g.rotate(-a);
    g.translate(0, 0.876 * L * 0.5);
    g.scale((Math.PI * 2 * 0.876 * L * 0.5) / total, 1);
    g.fillText(c, 0, 0);
    g.restore();
  });
  return hoja;
}

function dibujarChip() {
  const hoja = Object.assign(document.createElement("canvas"), { width: 512, height: 256 });
  const g = hoja.getContext("2d");
  // Rojo: hay tinta. Verde: blanca; sin verde, menta.
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "rgb(255, 0, 0)";
  g.lineWidth = 7;
  g.strokeRect(9, 9, 494, 238);
  g.fillStyle = "rgb(255, 0, 0)";
  g.beginPath();
  g.arc(46, 46, 13, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgb(255, 255, 0)";
  g.font = '900 158px "Anybody", sans-serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("MAX", 256, 138);
  return hoja;
}

function plantar(caja) {
  const quieto = document.documentElement.classList.contains("quieto");
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const portada = document.querySelector(".portada");
  const cinta = document.querySelector(".cinta-marco");
  // El lienzo va detrás de los textos y cubre toda la portada: así ni las hojas ni los brillos se cortan.
  const cielo = document.querySelector("#cielo");
  const encender = () => {
    cielo.classList.add("viva");
    document.dispatchEvent(new CustomEvent("arbol:estrella"));
  };
  const pedir = montar("arbol", cielo.querySelector("canvas"), { detalle: innerWidth < 760 ? 0.66 : 1, quieto }, {
    alAvisar: encender,
    // Sin WebGL queda una foto del mismo árbol.
    alFallar() {
      encender();
      const foto = Object.assign(new Image(), { src: new URL("../img/arbol.webp", import.meta.url).href, alt: "" });
      caja.replaceChildren(foto);
    },
  });

  const medir = () => {
    const { left, top, width, height } = caja.getBoundingClientRect();
    const banda = cinta.getBoundingClientRect();
    const tope = top + scrollY;
    const arriba = Math.max(0, Math.round(tope - height * 0.6));
    // Termina debajo de la cinta, que tapa ese borde.
    const alto = Math.round(banda.top + banda.height / 2 + scrollY) - arriba;
    const ancho = document.documentElement.clientWidth;
    const columna = portada.querySelector(".portada__texto").getBoundingClientRect().right;
    const arbol = { x: left + width / 2, y: tope + height / 2 - arriba, talla: height * 1.18 };
    Object.assign(cielo.style, { top: `${arriba}px`, height: `${alto}px` });
    for (const [clave, valor] of Object.entries(arbol)) cielo.style.setProperty(`--${clave}`, `${valor.toFixed(1)}px`);
    pedir("medir", { densidad: Math.min(1.5, devicePixelRatio || 1, Math.sqrt(3.2e6 / (ancho * alto))), ancho, alto, arbol, difumina: arriba > 0, texto: columna <= left ? columna : -ancho });
  };
  const vigia = new ResizeObserver(medir);
  for (const pieza of [caja, portada]) vigia.observe(pieza);
  medir();
  document.fonts.load('900 60px "Anybody"').catch(() => {}).then(async () => {
    const [placa, chip] = await Promise.all([createImageBitmap(dibujarPlaca()), createImageBitmap(dibujarChip())]);
    pedir("telas", { placa, chip });
  });
  if (quieto) return encender();
  // La entrada espera a que se vea buena parte del árbol, para que en teléfono nadie se la pierda.
  let empezo = false;
  new IntersectionObserver(([{ isIntersecting, intersectionRatio }]) => {
    empezo ||= intersectionRatio >= 0.35;
    pedir("ver", empezo && isIntersecting);
  }, { threshold: [0, 0.35] }).observe(caja);

  // Un toque: ola de luz en el árbol y la animación de «¡Feliz Navidad!» (la lanza efectos.js).
  const celebrar = (x, y) => {
    pedir("tocar");
    document.dispatchEvent(new CustomEvent("arbol:toque", { detail: { x, y } }));
  };
  caja.setAttribute("role", "button");
  caja.setAttribute("aria-label", "Árbol de Navidad: tócalo para ver la animación de Feliz Navidad");
  caja.tabIndex = 0;
  caja.addEventListener("click", (e) => celebrar(e.clientX, e.clientY));
  caja.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const { left, top, width, height } = caja.getBoundingClientRect();
    celebrar(left + width / 2, top + height / 2);
  });

  let y = scrollY;
  addEventListener("scroll", () => {
    const delta = scrollY - y;
    y = scrollY;
    if (y < innerHeight * 1.6) pedir("impulsar", delta * 0.012);
  }, { passive: true });
  if (fino) {
    portada.addEventListener("pointermove", (e) => {
      pedir("mirar", (e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
    }, { passive: true });
  }
}
