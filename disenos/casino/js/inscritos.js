import { SORTEO } from "../../../config.js";
import { rpc } from "./ruleta.js?v=25";

// Cuántos estudiantes van inscritos. Sale a partir de `contadorDesde`, para que al principio no se vea vacío.
const DESDE = SORTEO.contadorDesde ?? 20;
const FRASES = { cerrado: "estudiantes participan en el sorteo", finalizado: "estudiantes participaron en el sorteo" };
const caja = document.querySelector("#inscritos");
const [numero, frase] = caja.children;
const quieto = document.documentElement.classList.contains("quieto");
let visto = DESDE - 1;
let cuadro = 0;

const contar = (total) => {
  cancelAnimationFrame(cuadro);
  const desde = quieto || document.hidden ? total : visto;
  const inicio = performance.now();
  const dura = Math.min(1400, 260 * Math.abs(total - desde));
  visto = total;
  const paso = (ahora) => {
    const u = dura ? Math.min(1, Math.max(0, (ahora - inicio) / dura)) : 1;
    numero.textContent = Math.round(desde + (total - desde) * (1 - (1 - u) ** 3)).toLocaleString("es-VE");
    if (u < 1) cuadro = requestAnimationFrame(paso);
  };
  paso(inicio);
};

const leer = async () => {
  if (document.hidden) return;
  const { inscritos } = await rpc("estado_sorteo");
  caja.hidden = !(inscritos >= DESDE);
  if (caja.hidden) return;
  frase.textContent = FRASES[document.body.dataset.estado] ?? "estudiantes ya se inscribieron";
  if (inscritos !== visto) contar(inscritos);
};
const revisar = () => leer().catch(() => {});
revisar();
setInterval(revisar, 60000);
document.addEventListener("visibilitychange", revisar);
