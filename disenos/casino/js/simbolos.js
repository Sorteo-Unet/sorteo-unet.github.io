import { montar } from "./lienzos.js?v=25";
import { indice, LUGARES, PASO } from "./motor-simbolos.js?v=25";

// Símbolos de la mesa de encantamientos en las filas de los ganadores que faltan por salir.
// Cuando sale uno, los símbolos de su fila se traducen a su nombre, letra por letra.
const MARGEN = 30;
const lista = document.querySelector(".incognitas");
const zona = document.querySelector(".vivo__texto");
if (lista && zona) encantar();

function encantar() {
  const quieto = document.documentElement.classList.contains("quieto");
  const lienzo = Object.assign(document.createElement("canvas"), { className: "simbolos" });
  lienzo.setAttribute("aria-hidden", "true");
  const filas = [...lista.children].map((celda, n) => ({ n, casilla: celda.lastElementChild }));
  const nombres = [];
  filas.forEach(({ casilla }) => casilla.classList.add("encantada"));
  zona.append(lienzo);
  const pedir = montar("simbolos", lienzo, { filas: filas.length, quieto });

  // Centro de un elemento dentro del lienzo, sin contar las transformaciones del scroll.
  const centro = (elemento) => {
    let x = elemento.offsetWidth / 2 + MARGEN;
    let y = elemento.offsetHeight / 2 + MARGEN - lista.offsetTop;
    for (let e = elemento; e && e !== zona; e = e.offsetParent) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return [x, y];
  };

  const medir = () => {
    const ancho = lista.offsetWidth + MARGEN * 2;
    const alto = lista.offsetHeight + MARGEN * 2;
    Object.assign(lienzo.style, { left: `${-MARGEN}px`, top: `${lista.offsetTop - MARGEN}px`, width: `${ancho}px`, height: `${alto}px` });
    pedir("medir", {
      densidad: Math.min(3, devicePixelRatio || 1),
      ancho,
      alto,
      lugares: filas.map(({ n, casilla }) => {
        const [x, y] = centro(casilla);
        return { n, x: x - ((LUGARES - 1) * PASO) / 2, y };
      }),
      letras: nombres.map(({ piezas }) => piezas.map(centro)),
    });
  };

  const traducir = (casilla) => {
    const texto = casilla.textContent;
    const piezas = [];
    const letras = [];
    casilla.textContent = "";
    for (const caracter of texto) {
      // Los espacios van como texto suelto para que el nombre pueda bajar de línea.
      if (caracter === " ") {
        casilla.append(" ");
        continue;
      }
      const pieza = document.createElement("span");
      const suya = indice(caracter);
      const sale = 0.75 + letras.length * 0.075;
      pieza.textContent = caracter;
      casilla.append(pieza);
      pieza.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: sale * 1000, fill: "backwards" });
      if (suya < 0 || suya > 25) continue;
      piezas.push(pieza);
      letras.push({ suya, sale });
    }
    const fin = 0.75 + letras.length * 0.075 + 0.5;
    letras.forEach((letra, i) => ([letra.x, letra.y] = centro(piezas[i])));
    const nombre = { piezas };
    nombres.push(nombre);
    pedir("traducir", { letras, fin });
    setTimeout(() => {
      nombres.splice(nombres.indexOf(nombre), 1);
      casilla.textContent = texto;
    }, fin * 1000);
  };

  new MutationObserver(() => {
    const fuera = filas.filter(({ casilla }) => !casilla.isConnected);
    if (!fuera.length) return;
    for (const fila of fuera) {
      filas.splice(filas.indexOf(fila), 1);
      const celda = lista.children[fila.n];
      if (!quieto && celda.classList.contains("revelado")) traducir(celda.lastElementChild);
    }
    medir();
  }).observe(lista, { childList: true, subtree: true });

  if (!quieto) new IntersectionObserver(([{ isIntersecting }]) => pedir("ver", isIntersecting), { rootMargin: "80px" }).observe(lista);
  new ResizeObserver(medir).observe(lista);
  medir();
}
