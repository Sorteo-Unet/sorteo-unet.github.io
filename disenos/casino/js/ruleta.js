import { SUPABASE_URL, SUPABASE_KEY, SORTEO } from "../../../config.js";
import { alternarSonido, estadoSonido } from "./altavoz.js?v=24";
import { presentar } from "./escena.js?v=24";

const ensayo = new URLSearchParams(location.search).get("ensayo");
const simular = ensayo === null ? null : import("./ensayo.js?v=24").then((modulo) => modulo.simular);

const GAJOS = 24;
const ANGULO = 360 / GAJOS;
const PAUSA = 2500;
const EN_VIVO = 60000;
const PUESTOS = 4;

const disco = document.querySelector(".ruleta__disco");
const celdas = document.querySelector(".incognitas");
const texto = document.querySelector(".vivo__texto");
const sonido = document.querySelector("#activar-sonido");
const pausado = (() => {
  try {
    return localStorage.getItem("sorteo-animaciones") === "pausa";
  } catch {
    return false;
  }
})();
const sinMovimiento = pausado || !("animate" in Element.prototype);

const simulado = Date.parse(new URLSearchParams(location.search).get("ahora"));
const desfase = Number.isNaN(simulado) ? 0 : simulado - Date.now();
const cercaDelSorteo = () => Date.now() + desfase > new Date(SORTEO.sorteo) - 600000;

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
const azar = (total) => Math.floor(Math.random() * total);
export const rpc = async (nombre) => {
  if (simular) return (await simular)(nombre, Number(ensayo) || PUESTOS);
  const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nombre}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
  return respuesta.json();
};

const mostrados = new Map();
let nombres = [];
let letreros = [];
let mensaje = null;

const cartel = document.createElement("p");
cartel.className = "ruleta__cartel";
cartel.hidden = true;
cartel.setAttribute("aria-hidden", "true");

const preparar = () => {
  if (mensaje) return;
  document.body.dataset.sorteo = "iniciado";
  celdas.removeAttribute("aria-hidden");
  mensaje = document.createElement("p");
  mensaje.className = "vivo__falta";
  mensaje.setAttribute("role", "status");
  texto.append(mensaje);
  disco.closest(".vivo__ruleta").append(cartel);
  letreros = Array.from({ length: GAJOS }, (_, i) => {
    const letrero = document.createElementNS("http://www.w3.org/2000/svg", "text");
    letrero.setAttribute("class", "ruleta__nombre");
    letrero.setAttribute("transform", `rotate(${(i + 0.5) * ANGULO} 200 200) translate(200 64) rotate(90)`);
    letrero.setAttribute("dominant-baseline", "central");
    return disco.appendChild(letrero);
  });
};

const escribir = (puesto, nombre) => {
  const celda = celdas.children[puesto - 1];
  if (!celda) return;
  const casilla = document.createElement("b");
  casilla.textContent = nombre;
  celda.lastElementChild.replaceWith(casilla);
  celda.classList.toggle("revelado", mostrados.has(puesto));
};

const abreviar = (nombre) => {
  const [primero, segundo] = nombre.split(" ");
  return segundo ? `${primero} ${segundo[0]}.` : primero;
};

const rotular = (gajo, ganador) => {
  const bolsa = nombres.length ? [...nombres] : [ganador];
  const mezcla = [];
  while (mezcla.length < GAJOS) {
    const resto = [...bolsa];
    while (resto.length && mezcla.length < GAJOS) mezcla.push(resto.splice(azar(resto.length), 1)[0]);
  }
  mezcla[gajo] = ganador;
  letreros.forEach((letrero, i) => {
    const nombre = mezcla[i];
    letrero.classList.remove("ganador");
    letrero.textContent = nombre.length > 13 ? `${nombre.slice(0, 12)}…` : nombre;
  });
};

const girarHasta = async (ganador, puesto) => {
  const gajo = azar(GAJOS);
  const { left, top, width, height } = disco.closest(".vivo__ruleta").getBoundingClientRect();
  const aLaVista = top + height > 0 && top < innerHeight;
  const completa = top >= 0 && top + height <= innerHeight;
  // La ruleta de la página se acomoda en el ganador cuando la escena ya la tapa, para no adelantar el resultado.
  let lista = false;
  const acomodar = () => {
    if (lista) return;
    lista = true;
    rotular(gajo, abreviar(ganador));
    disco.style.animation = "none";
    disco.style.transform = `rotate(${-(gajo + 0.5) * ANGULO}deg)`;
    letreros[gajo].classList.add("ganador");
    cartel.textContent = ganador;
    cartel.hidden = false;
    if (!completa) document.querySelector("#en-vivo").scrollIntoView({ behavior: "instant" });
  };
  await presentar({
    puesto,
    total: PUESTOS,
    nombre: ganador,
    corto: abreviar(ganador),
    nombres,
    ensayo: Boolean(simular),
    origen: aLaVista ? { x: left + width / 2, y: top + height / 2, r: width * 0.4 } : null,
    alCubrir: acomodar,
  }).catch(console.error);
  acomodar();
};

const revisar = async () => {
  const ganadores = await rpc("ganadores");
  if (!ganadores.length && !mensaje) return;

  let animar = !sinMovimiento;
  if (!mensaje) {
    const [estado, lista] = await Promise.all([rpc("estado_sorteo"), rpc("nombres_ruleta").catch(() => [])]);
    const ultimo = Math.max(...ganadores.map((g) => Date.parse(g.sorteado_en)));
    animar &&= Date.parse(estado.ahora) - ultimo < EN_VIVO;
    nombres = [...lista];
    preparar();
  }

  for (let puesto = 1; puesto <= PUESTOS; puesto++) {
    if (mostrados.has(puesto) && !ganadores.some((g) => g.puesto === puesto)) {
      mostrados.delete(puesto);
      cartel.hidden = true;
      escribir(puesto, "Se sortea de nuevo");
    }
  }
  for (const { puesto, nombre, sorteado_en } of ganadores) {
    if (mostrados.get(puesto) === sorteado_en) continue;
    if (animar) {
      mensaje.textContent = `Girando por el puesto ${puesto}…`;
      await girarHasta(nombre, puesto);
    }
    mostrados.set(puesto, sorteado_en);
    escribir(puesto, nombre);
    // Quien ya ganó no vuelve a salir en la rueda.
    const repetido = nombres.indexOf(abreviar(nombre));
    if (repetido >= 0) nombres.splice(repetido, 1);
    mensaje.textContent = `Ganador ${puesto}: ${nombre}`;
    if (animar) await esperar(PAUSA);
  }
  mensaje.textContent =
    mostrados.size === PUESTOS ? "Ya tenemos a los cuatro ganadores." : "Hay un puesto que se va a sortear de nuevo.";
  if (simular) mensaje.textContent = "Fin del ensayo: los nombres son inventados.";
};

const mostrarSonido = () => {
  const enEspera = Boolean(simular) || document.body.dataset.estado === "cerrado";
  sonido.hidden = sinMovimiento || !enEspera || mostrados.size === PUESTOS;
};
sonido.addEventListener("click", alternarSonido);
const reflejarSonido = () => {
  const estado = estadoSonido();
  sonido.setAttribute("aria-pressed", String(estado === "listo"));
  sonido.lastElementChild.textContent = { listo: "Sonido activado", espera: "Toca para activar el sonido", apagado: "Activar sonido" }[estado];
};
document.addEventListener("sorteo:sonido", reflejarSonido);
reflejarSonido();

const vigilar = async () => {
  for (;;) {
    mostrarSonido();
    if (!document.hidden) await revisar().catch(() => {});
    await esperar(simular ? 700 : (cercaDelSorteo() ? 4000 : 60000) + azar(1000));
  }
};

if (disco && celdas && texto) vigilar();
