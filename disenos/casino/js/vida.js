// Efectos de la propuesta: red neuronal, fuegos, nieve y movimiento con el scroll.
import { lanzar } from "./fuegos.js?v=24";
import { montar } from "./lienzos.js?v=24";

const $ = (selector) => document.querySelector(selector);
const quieto = document.documentElement.classList.contains("quieto");
// Algunos telefonos dicen tener mouse: por eso tambien cuenta una pantalla tactil pequena.
const telefono = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600;
const fino = !telefono && matchMedia("(hover: hover) and (pointer: fine)").matches;
document.documentElement.classList.toggle("tactil", !fino);
const azar = (min, max) => min + Math.random() * (max - min);
const OSCURO = ["#ffffff", "#35e6b4", "#9db4ff"];
const CLARO = ["#1637ee", "#070c2b", "#12b98a"];

const pasos = $("#como-participar");
const premio = $("#premio");
const vivo = $("#en-vivo");
const cifra = $("#premio h2 b");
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
  const densidad = Math.min(devicePixelRatio || 1, 1.5);
  const cubrir = (seccion, motor) => {
    const lienzo = Object.assign(document.createElement("canvas"), { className: "red" });
    lienzo.setAttribute("aria-hidden", "true");
    seccion.prepend(lienzo);
    const pedir = montar(motor, lienzo);
    const medir = () => pedir("medir", { densidad, ancho: document.documentElement.clientWidth, alto: seccion.offsetHeight });
    new ResizeObserver(medir).observe(seccion);
    medir();
    new IntersectionObserver(([{ isIntersecting }]) => pedir("ver", isIntersecting), { rootMargin: "-60px 0px" }).observe(seccion);
    return pedir;
  };
  const red = cubrir(pasos, "red");
  cubrir(vivo, "nieve");

  const rafaga = (colores) => [0.2, 0.52, 0.82].forEach((px, i) => setTimeout(() => lanzar(innerWidth * px, innerHeight * azar(0.18, 0.38), colores), i * 330));
  const lanzarEn = (e) => lanzar(e.clientX, e.clientY, e.target.closest("#como-participar, #bases") ? CLARO : OSCURO);
  // La franja de arriba es de la guirnalda: tocar un bombillo le cambia el color.
  const ocupado = (e) => e.pageY < 76 || e.target.closest("a, button, summary, .arbol, .escena, .barra");
  if (fino) addEventListener("pointerdown", (e) => ocupado(e) || lanzarEn(e));
  else toques(lanzarEn, ocupado);

  if (fino) {
    pasos.addEventListener("pointermove", (e) => red("apuntar", e.clientX, e.clientY - pasos.getBoundingClientRect().top), { passive: true });
    pasos.addEventListener("pointerleave", () => red("apuntar", -999, -999));
    // En telefonos los fuegos salen solo con los tres toques.
    const vistos = new IntersectionObserver((entradas) => {
      for (const { isIntersecting, target } of entradas) {
        if (!isIntersecting) continue;
        vistos.unobserve(target);
        rafaga(OSCURO);
      }
    }, { threshold: 0.35 });
    [premio, $("#organizan")].forEach((zona) => zona && vistos.observe(zona));
    // En la portada salen cuando la estrella llega a la punta del árbol.
    document.addEventListener("arbol:estrella", () => rafaga(OSCURO), { once: true });
  }

  const mover = () => {
    const alto = innerHeight;
    const avance = Math.min(1, Math.max(0, (alto * 0.98 - cifra.getBoundingClientRect().top) / (alto * 0.5)));
    const texto = `${Math.round(200 * (1 - (1 - avance) ** 2))} USD`;
    if (cifra.textContent !== texto) cifra.textContent = texto;
  };
  addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
  mover();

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
