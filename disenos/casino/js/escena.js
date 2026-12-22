import { montar } from "./lienzos.js?v=20";
import { agenda, DURACION, encuadre, GAJOS, marcas, PASO, planear, suave, tensar, TONOS, tramo } from "./plan.js?v=20";
import { probar, programar } from "./sonido.js?v=20";
import { hojaDe as lienzo, VUELTA } from "./trazo.js?v=20";

// Escena del ganador a pantalla completa. Aquí van los textos, el sonido y las hojas de la rueda;
// el dibujo lo hace motor-escena.js en un hilo aparte.
const MONTO = 200;
const FONDOS = ["#1637ee", "#0d1f9c", "#1637ee", "#0d1f9c", "#1637ee", "#0d1f9c"];

const PIEZAS = Object.fromEntries(
  ["disco", "lustre", "aro", "torreta", "aguja"].map((nombre) => {
    const imagen = new Image();
    imagen.src = new URL(`../img/ruleta/${nombre}.webp`, import.meta.url).href;
    return [nombre, imagen];
  })
);
const cargadas = Promise.allSettled(Object.values(PIEZAS).map((imagen) => imagen.decode()));
const hayPiezas = () => Object.values(PIEZAS).every((imagen) => imagen.complete && imagen.naturalWidth);

const dibujarCasino = (rotulos, radio, conNombres) => {
  const lado = Math.ceil(radio * 2.04);
  const hoja = lienzo(lado, lado);
  const g = hoja.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(PIEZAS.disco, 0, 0, lado, lado);
  if (!conNombres) return hoja;
  g.translate(lado / 2, lado / 2);
  g.font = `700 ${radio * 0.076}px "Instrument Sans", system-ui, sans-serif`;
  g.textAlign = "right";
  g.textBaseline = "middle";
  g.fillStyle = "#fff8e6";
  g.shadowColor = "rgba(0, 0, 0, 0.75)";
  g.shadowBlur = radio * 0.012;
  g.shadowOffsetY = radio * 0.004;
  rotulos.forEach((rotulo, i) => {
    g.save();
    g.rotate((i + 0.5) * PASO - Math.PI / 2);
    g.fillText(rotulo.length > 13 ? `${rotulo.slice(0, 12)}…` : rotulo, radio * 0.9, 0);
    g.restore();
  });
  return hoja;
};

const dibujarRueda = (rotulos, radio, conNombres) => {
  // Si las imagenes no cargan, la ruleta sencilla mantiene el sorteo en marcha.
  if (hayPiezas()) return dibujarCasino(rotulos, radio, conNombres);
  const lado = Math.ceil(radio * 2.04);
  const hoja = lienzo(lado, lado);
  const g = hoja.getContext("2d");
  g.translate(lado / 2, lado / 2);
  rotulos.forEach((rotulo, i) => {
    const a = i * PASO - Math.PI / 2;
    const relleno = g.createRadialGradient(0, 0, radio * 0.16, 0, 0, radio);
    relleno.addColorStop(0, "#070c2b");
    relleno.addColorStop(0.62, FONDOS[i % FONDOS.length]);
    relleno.addColorStop(1, FONDOS[i % FONDOS.length]);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, radio * 0.97, a, a + PASO);
    g.closePath();
    g.fillStyle = relleno;
    g.fill();
    g.beginPath();
    g.arc(0, 0, radio * 0.945, a + 0.014, a + PASO - 0.014);
    g.lineWidth = radio * 0.05;
    g.strokeStyle = TONOS[i % TONOS.length];
    g.stroke();
    g.beginPath();
    g.moveTo(Math.cos(a) * radio * 0.2, Math.sin(a) * radio * 0.2);
    g.lineTo(Math.cos(a) * radio * 0.92, Math.sin(a) * radio * 0.92);
    g.lineWidth = radio * 0.007;
    g.strokeStyle = "rgba(200, 220, 255, 0.24)";
    g.stroke();
    if (!conNombres) return;
    g.save();
    g.rotate(a + PASO / 2);
    g.font = `700 ${radio * 0.072}px Inter, system-ui, sans-serif`;
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    g.fillText(rotulo.length > 13 ? `${rotulo.slice(0, 12)}…` : rotulo, radio * 0.885, 0);
    g.restore();
  });
  for (let i = 0; i < GAJOS; i++) {
    const a = i * PASO - Math.PI / 2;
    g.beginPath();
    g.arc(Math.cos(a) * radio * 0.978, Math.sin(a) * radio * 0.978, radio * 0.017, 0, VUELTA);
    g.fillStyle = "#ffffff";
    g.fill();
  }
  return hoja;
};

const PLANTILLA = `
<canvas class="escena__fondo"></canvas>
<p class="escena__cuenta" aria-hidden="true"></p>
<div class="escena__visor" aria-hidden="true"></div>
<p class="escena__frase" aria-hidden="true"></p>
<div class="escena__premio">
  <p class="escena__lema">¡Tenemos ganador!</p>
  <p class="escena__nombre"></p>
  <p class="escena__vale"><span>Créditos para Devin Max</span><b>0 USD</b></p>
  <p class="escena__felicidad"></p>
</div>
<canvas class="escena__frente"></canvas>
<header class="escena__cabeza"><p></p><ol></ol></header>
<button class="escena__boton escena__boton--sonido" type="button" aria-label="Sonido" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="escena__ondas" d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.4a8 8 0 0 1 0 11.2"/><path class="escena__tachado" d="m16 9.5 5 5M21 9.5l-5 5"/></svg></button>
<button class="escena__boton escena__boton--cerrar" type="button" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;

let audio = null;
let actual = null;

const sonar = () => {
  const ctx = audio;
  const escena = actual;
  if (!ctx) return;
  // El navegador puede haber pausado el audio (pantalla bloqueada, otra pestaña): se programa al reanudarlo.
  ctx.resume().then(() => {
    if (audio !== ctx || actual !== escena) return;
    if (escena) escena.callar = programar(ctx, escena.plan, ctx.currentTime + 0.05 - (performance.now() - escena.inicio) / 1000);
    else probar(ctx);
  });
};

// Tiene que llamarse desde un toque: los navegadores no dejan sonar nada antes.
export const alternarSonido = () => {
  if (audio) {
    audio.close();
    audio = null;
    if (actual) actual.callar = null;
  } else {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    audio = new Contexto();
    sonar();
  }
  document.dispatchEvent(new CustomEvent("sorteo:sonido", { detail: Boolean(audio) }));
};

const mostrar = ({ puesto, total, nombre, corto, nombres, origen, ensayo = false, practica = "", alCubrir }) =>
  new Promise((resolver) => {
    const datos = { puesto, nombre, corto, nombres };
    const plan = planear(datos);
    const { rotulos, cruces, rapidez } = plan;
    const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const enfocado = document.activeElement;
    const medidor = document.createElement("canvas").getContext("2d");

    const capa = document.createElement("section");
    capa.className = "escena";
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-label", "Sorteo en vivo");
    capa.innerHTML = PLANTILLA;
    const $ = (selector) => capa.querySelector(selector);
    const cuenta = $(".escena__cuenta");
    const visor = $(".escena__visor");
    const frase = $(".escena__frase");
    const monto = $(".escena__vale b");
    const letrero = $(".escena__nombre");
    const botonSonido = $(".escena__boton--sonido");

    $(".escena__cabeza p").textContent = `Ganador ${puesto} de ${total}`;
    const puestos = Array.from({ length: total }, (_, i) => {
      const luz = document.createElement("li");
      luz.classList.toggle("lleno", i < puesto - 1);
      $(".escena__cabeza ol").append(luz);
      return luz;
    });
    let indice = 0;
    nombre.split(" ").forEach((palabra, i) => {
      if (i) letrero.append(" ");
      const grupo = document.createElement("span");
      grupo.className = "escena__palabra";
      for (const caracter of palabra.toUpperCase()) {
        const letra = document.createElement("span");
        letra.className = "escena__letra";
        letra.dataset.letra = letra.textContent = caracter;
        letra.style.setProperty("--i", indice++);
        grupo.append(letra);
      }
      letrero.append(grupo);
    });
    letrero.setAttribute("aria-label", nombre);
    $(".escena__felicidad").textContent = `¡Felicidades, ${nombre.split(" ")[0]}! Toda la UNET celebra contigo.`;
    if (practica) {
      $(".escena__cabeza").hidden = true;
      $(".escena__lema").textContent = "Te salió";
      $(".escena__vale").hidden = true;
      $(".escena__felicidad").textContent = practica;
    }
    if (ensayo || practica) {
      const aviso = document.createElement("p");
      aviso.className = "escena__ensayo";
      aviso.textContent = practica ? "Giro de práctica, no cuenta para el sorteo" : "Ensayo · nombres inventados";
      capa.append(aviso);
    }

    let inicio = null;
    let cerrada = false;
    let cubierta = false;
    let cuadro = 0;
    let limite = 0;
    let vez = 0;
    let siguiente = 0;
    let ultimo = -1;

    const terminar = () => {
      if (cerrada) return;
      cerrada = true;
      clearTimeout(limite);
      cancelAnimationFrame(cuadro);
      removeEventListener("resize", ajustar);
      removeEventListener("keydown", tecla);
      capa.remove();
      atras("quitar");
      frente("quitar");
      actual?.callar?.();
      actual = null;
      enfocado?.focus?.({ preventScroll: true });
      resolver();
    };
    const tecla = (evento) => evento.key === "Escape" && terminar();

    const alAvisar = (dato) => (dato === "listo" ? arrancar() : terminar());
    const atras = montar("escena", $(".escena__fondo"), { plan: datos, origen, fino }, { siempre: true, alAvisar, alFallar: () => terminar() });
    const frente = montar("escenaFrente", $(".escena__frente"), { nombre, fino }, { siempre: true });

    const ajustar = async () => {
      // En pantallas grandes, más densidad cuesta cuadros y casi no se nota.
      const densidad = Math.min(devicePixelRatio || 1, innerWidth * innerHeight > 600000 ? 1.4 : 1.75);
      const [W, H] = [innerWidth, innerHeight];
      const { R, CY } = encuadre(W, H);
      capa.style.setProperty("--cy", `${CY}px`);
      capa.style.setProperty("--vy", `${Math.min(CY + R * 1.16 + 26, H - (H < 520 ? 62 : 120))}px`);

      medidor.font = '900 100px "Anybody", sans-serif';
      const anchos = nombre.toUpperCase().split(" ").map((palabra) => medidor.measureText(palabra).width / 100);
      const espacio = medidor.measureText(" ").width / 100;
      const lineas = (cuerpo) => {
        let cuantas = 1;
        let x = 0;
        for (const ancho of anchos) {
          if (x && (x + espacio + ancho) * cuerpo > W - 44) {
            cuantas++;
            x = ancho;
          } else x += (x ? espacio : 0) + ancho;
        }
        return cuantas;
      };
      let cuerpo = Math.min(W * 0.17, H * 0.13, 116, (W - 44) / Math.max(...anchos));
      while (cuerpo > 16 && lineas(cuerpo) * cuerpo * 1.1 > H * (H >= W ? 0.34 : 0.3)) cuerpo -= 1;
      letrero.style.fontSize = `${cuerpo}px`;

      atras("medir", { densidad, ancho: W, alto: H });
      frente("medir", { densidad: Math.min(densidad, 1.25), ancho: W, alto: H });
      const turno = ++vez;
      const hojas = { rueda: dibujarRueda(rotulos, Math.min(760, R * densidad * 1.5), true), veloz: dibujarRueda(rotulos, R * densidad, false) };
      if (hayPiezas()) for (const parte of ["lustre", "aro", "torreta", "aguja"]) hojas[parte] = PIEZAS[parte];
      const imagenes = await Promise.all(Object.entries(hojas).map(async ([parte, hoja]) => [parte, await createImageBitmap(hoja)]));
      if (turno === vez && !cerrada) atras("imagenes", Object.fromEntries(imagenes));
    };

    const decir = (texto) => {
      frase.textContent = texto;
      frase.classList.remove("dicha");
      void frase.offsetWidth;
      frase.classList.toggle("dicha", Boolean(texto));
    };
    const eventos = agenda([
      ...[3, 2, 1].map((n, i) => ({ t: marcas.cuenta + i * 0.9, hacer: () => (cuenta.textContent = n) })),
      { t: marcas.giro + 0.5, hacer: () => decir("¡Allá va!") },
      { t: marcas.giro + 3.4, hacer: () => decir("¿Quién será?") },
      { t: marcas.silencio - 2.6, hacer: () => decir("Ya casi…") },
      { t: marcas.silencio - 0.55, hacer: () => decir("") },
      { t: marcas.silencio, hacer: () => visor.classList.add("elegido") },
      {
        t: marcas.premio,
        siempre: true,
        hacer() {
          capa.classList.add("gano");
          navigator.vibrate?.([60, 40, 60, 40, 220]);
        },
      },
      { t: marcas.premio + 0.35, siempre: true, hacer: () => puestos[puesto - 1]?.classList.add("lleno", "nuevo") },
      {
        t: marcas.premio + 2.72,
        siempre: true,
        hacer() {
          monto.textContent = `${MONTO} USD`;
          monto.classList.add("lleno");
          const { left, top, width, height } = monto.getBoundingClientRect();
          if (width) atras("cobrar", left + width / 2, top + height / 2);
        },
      },
    ]);

    // Los textos que se mueven van como animaciones del navegador, que sí llegan a la frecuencia de la pantalla.
    const animar = () => {
      const muestras = (cuantas, cuadroDe) => Array.from({ length: cuantas + 1 }, (_, i) => cuadroDe(i / cuantas));
      capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 143, fill: "backwards" });
      capa.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.06)" }], { delay: marcas.salida * 1000, duration: DURACION.salida * 1000, easing: "ease-in-out", fill: "forwards" });
      const numero = muestras(36, (u) => {
        const crece = u < 0.22 ? 2.1 - 1.16 * (1 - (1 - u / 0.22) ** 3) : 0.94 + (0.1 * (u - 0.22)) / 0.78;
        return { transform: `translate(-50%, -50%) scale(${crece.toFixed(3)})`, opacity: Math.min(1, u * 9) * (1 - suave(tramo(u, 0.74, 1))) };
      });
      for (let i = 0; i < 3; i++) cuenta.animate(numero, { delay: (marcas.cuenta + i * 0.9) * 1000, duration: 900 });

      const dura = DURACION.giro + DURACION.silencio;
      let golpe = 1.4;
      let cruce = 0;
      visor.animate(
        muestras(Math.round(dura * 60), (u) => {
          const girado = u * dura;
          golpe *= Math.exp(-6 / 60);
          for (; cruce < cruces.length && cruces[cruce].t <= girado; cruce++) golpe = Math.max(golpe, 0.35 + (1 - rapidez(girado)) * 0.65);
          const aparece = suave(tramo(girado, 0.05, 0.45));
          return { transform: `translate(-50%, ${((1 - aparece) * 26).toFixed(1)}px) scale(${(1 + tensar(marcas.giro + girado) * 0.1 + golpe * 0.05).toFixed(3)})`, opacity: aparece };
        }),
        { delay: marcas.giro * 1000, duration: dura * 1000 }
      );
    };

    const contar = (t) => {
      const girado = t - marcas.giro;
      while (siguiente < cruces.length && cruces[siguiente].t <= girado) siguiente++;
      const gajo = siguiente ? cruces[siguiente - 1].gajo : GAJOS - 1;
      if (girado > 0 && t < marcas.premio && gajo !== ultimo) {
        ultimo = gajo;
        visor.textContent = rotulos[gajo];
        visor.style.setProperty("--tono", TONOS[gajo % TONOS.length]);
        if (rapidez(girado) < 0.12) navigator.vibrate?.(12);
      }
      const desde = t - marcas.premio;
      if (desde > 1.5 && desde < 2.72) monto.textContent = `${Math.round(MONTO * tramo(desde, 1.55, 2.7) ** 0.588)} USD`;
    };

    const paso = (ahora) => {
      const t = Math.max(0, (ahora - inicio) / 1000);
      if (t >= marcas.fin) return terminar();
      try {
        eventos(t);
        contar(t);
        if (!cubierta && t > 0.25) {
          cubierta = true;
          alCubrir?.();
        }
      } catch (error) {
        console.error(error);
        return terminar();
      }
      cuadro = requestAnimationFrame(paso);
    };

    // Empieza cuando el motor tiene el primer cuadro dibujado, para que la rueda no aparezca de golpe.
    const arrancar = () => {
      if (inicio !== null || cerrada) return;
      inicio = performance.now();
      actual = { plan, inicio };
      for (const pedir of [atras, frente]) {
        pedir("empezar", performance.timeOrigin + inicio);
        pedir("ver", true);
      }
      document.body.append(capa);
      capa.focus({ preventScroll: true });
      animar();
      // Si el navegador deja de dibujar, la escena se cierra igual y el ganador queda a la vista.
      limite = setTimeout(terminar, (marcas.fin + 1.5) * 1000);
      sonar();
      cuadro = requestAnimationFrame(paso);
    };

    const reflejar = () => botonSonido.setAttribute("aria-pressed", String(Boolean(audio)));
    reflejar();
    botonSonido.addEventListener("click", () => {
      alternarSonido();
      reflejar();
    });
    $(".escena__boton--cerrar").addEventListener("click", terminar);
    addEventListener("resize", ajustar);
    addEventListener("keydown", tecla);
    capa.tabIndex = -1;
    ajustar().catch(terminar);
    setTimeout(arrancar, 1500);
  });

export const presentar = async (opciones) => {
  await Promise.race([cargadas, new Promise((listo) => setTimeout(listo, 2500))]);
  return mostrar(opciones);
};
