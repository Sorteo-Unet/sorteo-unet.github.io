import { crearRitmo, medirRefresco } from "./ritmo.js?v=18";

// Reparte los lienzos animados: cada uno se dibuja en un hilo aparte (hilo.js) y, si el navegador no puede, en la página.
const SAFARI = "GestureEvent" in window;
const piezas = [];
let aparte = "OffscreenCanvas" in window && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
let hilo = null;
let ritmo = null;
let pausa = false;

const enLaPagina = async (pieza) => {
  const { motores } = await import("./motores.js?v=18");
  if (pieza.transferido) {
    const copia = pieza.lienzo.cloneNode();
    pieza.lienzo.replaceWith(copia);
    pieza.lienzo = copia;
  }
  let cuadro = null;
  let visible = false;
  ritmo ??= crearRitmo();
  let motor;
  try {
    motor = motores[pieza.motor](pieza.lienzo, pieza.datos, (pintar) => (cuadro = pintar));
  } catch (error) {
    pieza.enviar = null;
    return pieza.alFallar?.(error);
  }
  pieza.enviar = (orden, ...valores) => {
    if (orden === "ver") visible = valores[0];
    else if (orden !== "pausa") return motor[orden]?.(...valores);
    if (cuadro) ritmo.poner(cuadro, visible && !pausa);
  };
  pieza.estado.forEach((valores, orden) => pieza.enviar(orden, ...valores));
};

const abrirHilo = () => {
  hilo = new Worker(new URL("./hilo.js?v=18", import.meta.url), { type: "module" });
  hilo.onmessage = ({ data: { falla } }) => enLaPagina(piezas[falla]);
  hilo.onerror = () => {
    if (!aparte) return;
    aparte = false;
    hilo.terminate();
    piezas.forEach(enLaPagina);
  };
  if (!SAFARI) return;
  const sincronizar = () => aparte && !document.hidden && medirRefresco((refresco) => hilo.postMessage({ orden: "refresco", valores: [refresco] }));
  sincronizar();
  setInterval(sincronizar, 1500);
};

// Devuelve la función para darle órdenes al motor. "medir", "ver" y "telas" se recuerdan por si hay que empezar de nuevo.
export const montar = (motor, lienzo, datos = {}, alFallar = null) => {
  const id = piezas.length;
  const pieza = { motor, lienzo, datos, alFallar, transferido: false, enviar: null, estado: new Map() };
  piezas.push(pieza);
  if (aparte) {
    if (!hilo) abrirHilo();
    const fuera = lienzo.transferControlToOffscreen();
    pieza.transferido = true;
    pieza.enviar = (orden, ...valores) => hilo.postMessage({ id, orden, valores });
    hilo.postMessage({ id, motor, lienzo: fuera, datos, reloj: SAFARI, pausa }, [fuera]);
  } else enLaPagina(pieza);
  return (orden, ...valores) => {
    if (["medir", "ver", "telas"].includes(orden)) pieza.estado.set(orden, valores);
    pieza.enviar?.(orden, ...valores);
  };
};

// Todo se detiene con la pestaña oculta y mientras la escena del ganador ocupa la pantalla.
const revisar = () => {
  const ahora = document.hidden || Boolean(document.querySelector(".escena"));
  if (ahora === pausa) return;
  pausa = ahora;
  piezas.forEach((pieza) => pieza.enviar?.("pausa", pausa));
};
document.addEventListener("visibilitychange", revisar);
new MutationObserver(revisar).observe(document.body, { childList: true });
