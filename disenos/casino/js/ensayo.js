// Sorteo de mentira para practicar con ?ensayo o ?ensayo=1: no consulta ni toca la base de datos.
const NOMBRES = [
  "Ada L.", "Marie C.", "Alan T.", "Michael F.", "James M.", "Georg O.", "Alessandro V.", "André A.", "Heinrich H.", "Claude S.",
  "Grace H.", "Hedy L.", "Katherine J.", "Guglielmo M.", "Samuel M.", "Gustav K.", "Jack K.", "Robert N.", "John B.", "Lise M.",
  "Rosalind F.", "Emmy N.", "Carl G.", "Isaac N.", "Galileo G.", "Albert E.", "Richard F.", "Blaise P.", "Jacinto C.", "Humberto F.", "Nikola T.",
];
const GANADORES = ["Nikola Tesla", "Ada Lovelace", "Humberto Fernández Morán", "Grace Hopper"];

const ESPERA = 10000;
const inicio = Date.now();
let momento = null;

const aviso = document.createElement("p");
aviso.className = "vivo__falta";
aviso.textContent = "Ensayo con nombres inventados: empieza en 10 segundos.";
document.querySelector(".vivo__texto").append(aviso);
document.querySelector("#en-vivo").scrollIntoView({ behavior: "instant" });

export const simular = async (nombre, cuantos) => {
  if (nombre === "nombres_ruleta") return NOMBRES;
  if (nombre === "estado_sorteo") return { ahora: new Date().toISOString(), inscritos: NOMBRES.length };
  if (Date.now() - inicio < ESPERA) return [];
  aviso.remove();
  momento ??= new Date().toISOString();
  return GANADORES.slice(0, cuantos).map((ganador, i) => ({ puesto: i + 1, nombre: ganador, sorteado_en: momento }));
};
