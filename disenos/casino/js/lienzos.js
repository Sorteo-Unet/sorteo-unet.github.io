import { crearRitmo, medirRefresco } from "./ritmo.js?v=23";

// Reparte los lienzos animados: cada uno se dibuja en un hilo aparte (hilo.js) y, si el navegador no puede, en la página.
const SAFARI = "GestureEvent" in window;
// Safari no dice a cuántos refresca la pantalla. Las de 120 son todas de alto rango dinámico; en las demás basta con 60.
const RAPIDA = matchMedia("(dynamic-range: high)").matches;
const RECORDADAS = ["medir", "telas", "imagenes", "empezar", "ver"];
const piezas = new Map();
let serie = 0;
let aparte = "OffscreenCanvas" in window && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
let hilo = null;
let ritmo = null;
let enEscena = false;

// Todo se detiene con la pestaña oculta y, salvo la propia escena del ganador, mientras ella ocupa la pantalla.
const detenida = ({ siempre }) => document.hidden || (enEscena && !siempre);

const enLaPagina = async (pieza) => {
  const { motores } = await import("./motores.js?v=23");
  if (!piezas.has(pieza?.id)) return;
  if (pieza.transferido) {
    const copia = pieza.lienzo.cloneNode();
    pieza.lienzo.replaceWith(copia);
    pieza.lienzo = copia;
  }
  let cuadro = null;
  let visible = false;
  let motor;
  ritmo ??= crearRitmo();
  try {
    motor = motores[pieza.motor](pieza.lienzo, pieza.datos, (pintar) => (cuadro = pintar), (dato) => pieza.alAvisar?.(dato));
  } catch (error) {
    pieza.enviar = null;
    return pieza.alFallar?.(error);
  }
  pieza.enviar = (orden, ...valores) => {
    if (orden === "ver") visible = valores[0];
    else if (orden === "quitar") visible = false;
    else if (orden !== "pausa") return motor[orden]?.(...valores);
    if (cuadro) ritmo.poner(cuadro, visible && !detenida(pieza));
  };
  pieza.estado.forEach((valores, orden) => pieza.enviar(orden, ...valores));
};

const abrirHilo = () => {
  hilo = new Worker(new URL("./hilo.js?v=23", import.meta.url), { type: "module" });
  hilo.onmessage = ({ data: { id, falla, dato } }) => {
    if (falla) enLaPagina(piezas.get(falla));
    else piezas.get(id)?.alAvisar?.(dato);
  };
  hilo.onerror = () => {
    if (!aparte) return;
    aparte = false;
    hilo.terminate();
    piezas.forEach((pieza) => pieza.transferido && enLaPagina(pieza));
  };
  if (!SAFARI || !RAPIDA) return;
  const sincronizar = () => aparte && !document.hidden && medirRefresco((refresco) => hilo.postMessage({ orden: "refresco", valores: [refresco] }));
  sincronizar();
  setInterval(sincronizar, 1500);
};

// Devuelve la función para darle órdenes al motor. Las de RECORDADAS se repiten si hay que empezar de nuevo.
//   alAvisar: recibe lo que el motor quiera contar.   alFallar: el motor no pudo arrancar en ningún lado.
//   siempre: no se detiene con la escena del ganador.   enPagina: no usar el hilo.
export const montar = (motor, lienzo, datos = {}, { alAvisar, alFallar, siempre = false, enPagina = false } = {}) => {
  const id = ++serie;
  const pieza = { id, motor, lienzo, datos, alAvisar, alFallar, siempre, transferido: false, enviar: null, estado: new Map() };
  piezas.set(id, pieza);
  if (aparte && !enPagina) {
    if (!hilo) abrirHilo();
    const fuera = lienzo.transferControlToOffscreen();
    pieza.transferido = true;
    pieza.enviar = (orden, ...valores) => hilo.postMessage({ id, orden, valores });
    hilo.postMessage({ id, motor, lienzo: fuera, datos, reloj: SAFARI && RAPIDA, pausa: detenida(pieza) }, [fuera]);
  } else enLaPagina(pieza);
  return (orden, ...valores) => {
    if (RECORDADAS.includes(orden)) pieza.estado.set(orden, valores);
    pieza.enviar?.(orden, ...valores);
    if (orden === "quitar") piezas.delete(id);
  };
};

const avisarPausa = () => piezas.forEach((pieza) => pieza.enviar?.("pausa", detenida(pieza)));
document.addEventListener("visibilitychange", avisarPausa);
new MutationObserver(() => {
  const ahora = Boolean(document.querySelector(".escena"));
  if (ahora === enEscena) return;
  enEscena = ahora;
  avisarPausa();
}).observe(document.body, { childList: true });
