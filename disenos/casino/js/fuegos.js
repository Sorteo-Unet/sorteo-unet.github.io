import { montar } from "./lienzos.js?v=20";

// Fuegos artificiales de toda la página, en un solo lienzo que se muestra cuando hace falta.
const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
let lienzo = null;
let pedir = null;
let ultimo = 0;
let alTerminar = null;

const encender = (...orden) => {
  if (!pedir) {
    lienzo = Object.assign(document.createElement("canvas"), { className: "fuegos-lienzo" });
    lienzo.setAttribute("aria-hidden", "true");
    document.body.append(lienzo);
    pedir = montar("fuegos", lienzo, { fino }, {
      alAvisar() {
        // Si se lanzó otro mientras llegaba el aviso, todavía no termina.
        if (performance.now() - ultimo < 400) return;
        pedir("ver", false);
        lienzo.hidden = true;
        alTerminar?.();
      },
    });
    const medir = () => pedir("medir", { densidad: Math.min(devicePixelRatio || 1, fino ? 2 : 1.5), ancho: innerWidth, alto: innerHeight });
    addEventListener("resize", medir);
    medir();
  }
  ultimo = performance.now();
  lienzo.hidden = false;
  pedir("ver", true);
  pedir(...orden);
};

export const lanzar = (x, y, colores) => encender("lanzar", x, y, colores);
export const confeti = () => encender("confeti");

export const celebrar = () => {
  if (alTerminar || document.documentElement.classList.contains("quieto")) return;
  const velo = Object.assign(document.createElement("div"), { className: "fuegos-velo" });
  const saludo = Object.assign(document.createElement("div"), { className: "fuegos-saludo" });
  const linea = document.createElement("p");
  let i = 0;
  saludo.setAttribute("role", "status");
  linea.setAttribute("aria-label", "¡Feliz Navidad!");
  for (const palabra of ["¡Feliz", "Navidad!"]) {
    const grupo = document.createElement("span");
    grupo.setAttribute("aria-hidden", "true");
    for (const letra of palabra) {
      const pieza = Object.assign(document.createElement("b"), { textContent: letra });
      pieza.style.setProperty("--i", i++);
      grupo.append(pieza);
    }
    linea.append(grupo, " ");
  }
  saludo.append(linea);
  document.body.append(velo, saludo);
  const relojes = [
    setTimeout(() => velo.classList.add("visible"), 20),
    setTimeout(() => saludo.classList.add("visible"), 420),
    setTimeout(() => saludo.classList.add("sale"), 5200),
    setTimeout(() => alTerminar?.(), 13000),
  ];
  alTerminar = () => {
    alTerminar = null;
    relojes.forEach(clearTimeout);
    velo.classList.remove("visible");
    saludo.classList.add("sale");
    setTimeout(() => [velo, saludo].forEach((capa) => capa.remove()), 700);
  };
  encender("celebrar");
};
