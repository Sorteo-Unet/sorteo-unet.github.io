import { probar, programar } from "./sonido.js?v=23";

// Sonido de la escena del ganador. Viene activado, pero los navegadores no dejan sonar nada hasta que la persona toca
// la página: el primer toque en cualquier parte lo deja listo en silencio y, si la escena ya empezó, entra a tiempo.
const Contexto = window.AudioContext || window.webkitAudioContext;
const GESTOS = ["pointerdown", "pointerup", "mousedown", "touchend", "click", "keydown"];
let querido = true;
let permitido = false;
let ctx = null;
let escena = null;
let reposo = 0;
let hasta = 0;

// "listo": suena. "espera": falta que la persona toque la página. "apagado": lo silenció.
export const estadoSonido = () => (!Contexto || !querido ? "apagado" : permitido ? "listo" : "espera");
const avisar = () => document.dispatchEvent(new CustomEvent("sorteo:sonido", { detail: estadoSonido() }));
const permitir = (valor) => {
  if (permitido === valor) return;
  permitido = valor;
  avisar();
};
// En iPhone, "ambient" no corta la música de la persona; "playback" suena aunque el teléfono esté en silencio.
const sesion = (tipo) => {
  if (navigator.audioSession) navigator.audioSession.type = tipo;
};
// Fuera de la escena el audio se duerme. Si dos pasos lo piden a la vez, vale el que espera más.
const reposar = (ms) => {
  hasta = Math.max(hasta, performance.now() + ms);
  clearTimeout(reposo);
  reposo = setTimeout(() => {
    if (escena) return;
    ctx?.suspend();
    sesion("ambient");
  }, hasta - performance.now());
};

const programarEscena = () => {
  escena.callar = programar(ctx, escena.plan, ctx.currentTime + 0.05 - (performance.now() - escena.inicio) / 1000);
  escena.reloj = performance.now() / 1000 - ctx.currentTime;
};
// Si el sistema pausó el audio a mitad (otra aplicación, pantalla bloqueada), al volver se acomoda a la imagen.
const acomodar = () => {
  if (ctx.state !== "running" || !escena?.callar) return;
  if (Math.abs(performance.now() / 1000 - ctx.currentTime - escena.reloj) < 0.08) return;
  escena.callar();
  programarEscena();
};

const abrir = async (tipo) => {
  if (!Contexto || !querido) return;
  clearTimeout(reposo);
  sesion(tipo);
  if (!ctx) {
    ctx = new Contexto();
    ctx.addEventListener("statechange", acomodar);
  }
  await ctx.resume();
  permitir(true);
};

const entrar = async () => {
  const esta = escena;
  const limite = setTimeout(() => escena === esta && querido && permitir(false), 400);
  await abrir("playback");
  clearTimeout(limite);
  if (escena !== esta || !querido || esta.callar) return;
  programarEscena();
  // El audio puede tardar un poco en arrancar: se revisa que siga a la par de la imagen.
  setTimeout(acomodar, 500);
};

// La escena avisa cuándo empezó; devuelve la función para callarla al cerrarse.
export const sonar = (plan, inicio) => {
  escena = { plan, inicio, callar: null, reloj: 0 };
  const esta = escena;
  entrar().catch(console.error);
  return () => {
    esta.callar?.();
    if (escena !== esta) return;
    escena = null;
    reposar(4000);
  };
};

export const alternarSonido = async () => {
  if (querido && permitido) {
    querido = false;
    if (escena) {
      escena.callar?.();
      escena.callar = null;
    }
    return avisar();
  }
  querido = true;
  avisar();
  if (escena) return entrar();
  await abrir("playback");
  probar(ctx);
  reposar(2500);
};

const alTocar = ({ target }) => {
  // Los botones de sonido se encargan solos.
  if (!querido || target.closest?.("[data-sonido]")) return;
  if (escena) {
    if (!escena.callar || ctx?.state !== "running") entrar().catch(console.error);
  } else if (!permitido) abrir("ambient").then(() => reposar(300), console.error);
};
for (const gesto of GESTOS) addEventListener(gesto, alTocar, { capture: true, passive: true });
