import { montar } from "./lienzos.js?v=17";

// Árbol de la portada: prepara el lienzo, la placa y el chip, y le pasa los gestos al motor.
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
  const lienzo = caja.querySelector("canvas");
  // Sin WebGL queda una foto del mismo árbol.
  const pedir = montar("arbol", lienzo, { detalle: innerWidth < 760 ? 0.66 : 1, quieto }, () => {
    const foto = Object.assign(new Image(), { src: new URL("../img/arbol.webp", import.meta.url).href, alt: "" });
    caja.replaceChildren(foto);
  });

  const medir = () => pedir("medir", { densidad: Math.min(2, devicePixelRatio || 1), ancho: lienzo.offsetWidth, alto: lienzo.offsetHeight });
  new ResizeObserver(medir).observe(lienzo);
  medir();
  document.fonts.load('900 60px "Anybody"').catch(() => {}).then(async () => {
    const [placa, chip] = await Promise.all([createImageBitmap(dibujarPlaca()), createImageBitmap(dibujarChip())]);
    pedir("telas", { placa, chip });
  });
  if (quieto) return;
  new IntersectionObserver(([{ isIntersecting }]) => pedir("ver", isIntersecting)).observe(lienzo);

  let toque = null;
  caja.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary) return;
    toque = { x: e.clientX, y: e.clientY, ultimo: e.clientX, t: e.timeStamp, tv: e.timeStamp, v: 0, mueve: false };
  });
  caja.addEventListener("pointermove", (e) => {
    if (!toque) return;
    if (!toque.mueve) {
      if (Math.abs(e.clientX - toque.x) < 7) return;
      toque.mueve = true;
      toque.ultimo = e.clientX;
      caja.setPointerCapture(e.pointerId);
      caja.classList.add("agarrado");
      pedir("agarrar", true);
    }
    const delta = ((e.clientX - toque.ultimo) / caja.offsetWidth) * 3.4;
    const dt = Math.max(4, e.timeStamp - toque.tv) / 1000;
    toque.v = toque.v * 0.6 + (delta / dt) * 0.4;
    [toque.ultimo, toque.tv] = [e.clientX, e.timeStamp];
    pedir("girar", delta, Math.max(-14, Math.min(14, toque.v)));
  });
  const soltar = (e) => {
    if (!toque) return;
    if (toque.mueve) pedir("agarrar", false);
    else if (e.type === "pointerup" && e.timeStamp - toque.t < 450) {
      pedir("tocar");
      document.dispatchEvent(new CustomEvent("arbol:toque", { detail: { x: e.clientX, y: e.clientY } }));
    }
    toque = null;
    caja.classList.remove("agarrado");
  };
  caja.addEventListener("pointerup", soltar);
  caja.addEventListener("pointercancel", soltar);

  let y = scrollY;
  addEventListener("scroll", () => {
    const delta = scrollY - y;
    y = scrollY;
    if (y < innerHeight * 1.6) pedir("impulsar", delta * 0.012);
  }, { passive: true });
  if (fino) {
    document.querySelector(".portada").addEventListener("pointermove", (e) => {
      if (!toque) pedir("mirar", (e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
    }, { passive: true });
  }
}
