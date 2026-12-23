import { crearRitmo } from "./ritmo.js?v=25";
import { motores } from "./motores.js?v=25";

const piezas = new Map();
let ritmo = null;

onmessage = ({ data: { id, motor, lienzo, datos, reloj, pausa, orden, valores } }) => {
  if (orden === "refresco") return ritmo?.sincronizar(valores[0]);
  if (motor) {
    ritmo ??= crearRitmo(reloj);
    const pieza = { visible: false, pausa, cuadro: null };
    try {
      pieza.motor = motores[motor](lienzo, datos, (cuadro) => (pieza.cuadro = cuadro), (dato) => postMessage({ id, dato }));
      piezas.set(id, pieza);
    } catch (error) {
      postMessage({ falla: id, motivo: String(error) });
    }
    return;
  }
  const pieza = piezas.get(id);
  if (!pieza) return;
  if (orden === "ver") pieza.visible = valores[0];
  else if (orden === "pausa") pieza.pausa = valores[0];
  else if (orden === "quitar") {
    pieza.visible = false;
    piezas.delete(id);
    pieza.motor.quitar?.();
  } else return pieza.motor[orden]?.(...valores);
  if (pieza.cuadro) ritmo.poner(pieza.cuadro, pieza.visible && !pieza.pausa);
};
