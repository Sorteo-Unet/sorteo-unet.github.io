// Giro de practica: la misma escena del sorteo real, con premios en broma.
import { presentar } from "./escena.js?v=13";

const boton = document.getElementById("practicar");
const sale = document.getElementById("practica-sale");
const SUERTES = [
  ["Pan de jamón", "Honestamente, tampoco está mal."],
  ["Una siesta", "Te la ganaste, este semestre fue largo."],
  ["Reparación", "Mejor gira otra vez."],
  ["Casi casi", "El jueves sí es en serio."],
  ["Clase a las 7", "Lo sentimos mucho."],
  ["Café negro", "Como tu nota en Física."],
  ["Una hallaca", "La de tu mamá, que es la mejor."],
  ["Medias nuevas", "Cada Navidad tiene las suyas."],
];
let ultima = -1;

const retirar = () => {
  if (document.body.dataset.sorteo === "iniciado") boton.parentElement.remove();
};
new MutationObserver(retirar).observe(document.body, { attributes: true, attributeFilter: ["data-sorteo"] });
retirar();

boton.addEventListener("click", async () => {
  ultima = (ultima + 1 + Math.floor(Math.random() * (SUERTES.length - 1))) % SUERTES.length;
  const [nombre, frase] = SUERTES[ultima];
  sale.textContent = "";
  if (!document.documentElement.classList.contains("quieto")) {
    boton.disabled = true;
    const { left, top, width, height } = document.querySelector(".ruleta__disco").ownerSVGElement.getBoundingClientRect();
    await presentar({
      puesto: 1,
      total: 1,
      nombre,
      corto: nombre,
      nombres: SUERTES.map(([opcion]) => opcion),
      practica: frase,
      origen: { x: left + width / 2, y: top + height / 2, r: width * 0.4 },
    });
    boton.disabled = false;
  }
  sale.textContent = `Te salió: ${nombre.toLowerCase()}. ${frase}`;
});
