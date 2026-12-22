// Dibuja los símbolos de la mesa de encantamientos. Corre en el hilo de hilo.js: aquí no hay document.
// Es el Alfabeto Galáctico Estándar: cada símbolo es una letra, de la A a la Z, en 7 filas de 5 píxeles.
// Dibujos de Monocraft, con licencia OFL (fuentes/OFL-Monocraft.txt).
const TRAZOS = "698888o444421v4044622v0o4300hgggggvv0l0000222e222v0v444444404444404044444l4448a888a8h11111vii2448gu22448ga2aaa8a40v111vi00000i888c444v11110100a0v004444v0v00400h0h22488gaaaaaaa4ahhhhh";
const PALABRAS = [["suerte", "navidad"], ["unet", "sorteo"], ["devin", "ganador"]];
const PIXEL = 3;
const ALTO = PIXEL * 7;
export const LUGARES = 10;
export const PASO = PIXEL * 7;
export const indice = (letra) => letra.normalize("NFD").toLowerCase().charCodeAt(0) - 97;

const azar = (min, max) => min + Math.random() * (max - min);
const entero = (n) => Math.floor(Math.random() * n);
const limitar = (x) => Math.min(1, Math.max(0, x));
const suave = (u) => u * u * (3 - 2 * u);
const hojaDe = (ancho, alto) =>
  typeof document === "undefined" ? new OffscreenCanvas(ancho, alto) : Object.assign(document.createElement("canvas"), { width: ancho, height: alto });

export const simbolos = (lienzo, { filas: cuantas, quieto }, alPintar) => {
  const ctx = lienzo.getContext("2d");
  const filas = Array.from({ length: cuantas }, (_, n) => ({
    n,
    x: 0,
    y: 0,
    lugares: Array.from({ length: LUGARES }, () => ({ letra: entero(26), previa: 0, cambio: 1, visible: 1, luz: 0, espera: azar(0, 0.6) })),
    palabra: null,
    turno: 2.6 + n * 2.4,
    vez: 0,
  }));
  if (quieto) {
    for (const { n, lugares } of filas) {
      const palabra = PALABRAS[n % PALABRAS.length][0];
      lugares.forEach((lugar, i) => {
        const k = i - (LUGARES - palabra.length);
        Object.assign(lugar, k < 0 ? { visible: 0 } : { letra: indice(palabra[k]) });
      });
    }
  }

  let densidad = 1;
  let ancho = 0;
  let alto = 0;
  let hojas = null;
  let viajeras = [];
  let nombres = [];
  let nacer = 0;

  const estampar = (color, brillo = 0) => {
    const w = PIXEL * 5 + brillo * 2;
    const h = ALTO + brillo * 2;
    const hoja = hojaDe(Math.ceil(w * 26 * densidad), Math.ceil(h * densidad));
    const g = hoja.getContext("2d");
    g.scale(densidad, densidad);
    g.fillStyle = color;
    if (brillo) {
      g.shadowColor = color;
      g.shadowBlur = brillo * densidad;
    }
    for (let letra = 0; letra < 26; letra++) {
      g.beginPath();
      for (let f = 0; f < 7; f++) {
        const bits = parseInt(TRAZOS[letra * 7 + f], 32);
        for (let c = 0; c < 5; c++) if (bits & (16 >> c)) g.rect(letra * w + brillo + c * PIXEL, brillo + f * PIXEL, PIXEL, PIXEL);
      }
      g.fill();
    }
    return { hoja, w, h };
  };

  const dibujar = ({ hoja, w, h }, letra, x, y, alfa, escala = 1) => {
    if (alfa <= 0.01) return;
    ctx.globalAlpha = Math.min(1, alfa);
    ctx.drawImage(hoja, letra * w * densidad, 0, w * densidad, h * densidad, x - (w * escala) / 2, y - (h * escala) / 2, w * escala, h * escala);
  };

  const cambiar = (lugar, letra, luz = 0) => {
    if (luz < 0.5) lugar.previa = lugar.letra;
    lugar.cambio = luz < 0.5 ? 0 : 1;
    lugar.letra = letra;
    lugar.luz = Math.max(lugar.luz, luz);
    lugar.espera = azar(0.25, 1.05);
  };

  const mover = (dt) => {
    for (const fila of filas) {
      fila.turno -= dt;
      if (!fila.palabra && fila.turno < 0) {
        const opciones = PALABRAS[fila.n % PALABRAS.length];
        fila.palabra = { texto: opciones[fila.vez++ % opciones.length], t: 0 };
      }
      const p = fila.palabra;
      if (p) p.t += dt;
      fila.lugares.forEach((lugar, i) => {
        lugar.cambio = Math.min(1, lugar.cambio + dt * 6.5);
        lugar.luz = Math.max(0, lugar.luz - dt * 2.6);
        const k = p ? i - (LUGARES - p.texto.length) : -1;
        const fijo = p && p.t > i * 0.055 && p.t < 2.9;
        lugar.visible += ((fijo && k < 0 ? 0 : 1) - lugar.visible) * Math.min(1, dt * 9);
        if (fijo) {
          const letra = k >= 0 ? indice(p.texto[k]) : lugar.letra;
          if (letra !== lugar.letra) cambiar(lugar, letra, 1);
          else if (k >= 0 && !lugar.fijado) lugar.luz = 1;
          lugar.fijado = true;
          return;
        }
        lugar.fijado = false;
        lugar.espera -= dt;
        if (lugar.espera < 0) cambiar(lugar, entero(26));
      });
      if (p && p.t > 2.9) {
        fila.palabra = null;
        fila.turno = 5.2;
      }
    }

    nacer -= dt;
    const libres = filas.filter((fila) => !fila.palabra);
    if (nacer < 0 && libres.length) {
      nacer = azar(0.03, 0.09);
      const fila = libres[entero(libres.length)];
      const lugar = entero(LUGARES);
      const x1 = fila.x + lugar * PASO;
      const x0 = azar(Math.max(30, fila.x - 210), fila.x + PASO * 2);
      viajeras.push({ fila, lugar, letra: entero(26), t: 0, dura: azar(0.9, 1.7), x0, y0: fila.y + azar(-46, 46), x1, cx: (x0 + x1) / 2 + azar(-20, 20), cy: fila.y - azar(22, 58), giro: azar(-1.1, 1.1) });
    }
    viajeras = viajeras.filter((v) => {
      v.t += dt / v.dura;
      if (v.t < 1) return true;
      if (filas.includes(v.fila) && !v.fila.palabra) cambiar(v.fila.lugares[v.lugar], v.letra, 0.9);
      return false;
    });

    nombres = nombres.filter((nombre) => {
      nombre.t += dt;
      for (const letra of nombre.letras) {
        letra.espera -= dt;
        if (nombre.t >= letra.sale - 0.16) letra.vista = letra.suya;
        else if (letra.espera < 0) {
          letra.vista = entero(26);
          letra.espera = 0.07;
        }
      }
      return nombre.t < nombre.fin;
    });
  };

  const pintar = (t) => {
    if (!hojas) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, ancho, alto);
    const vaiven = (i, n) => (quieto ? 0 : Math.sin(t * 2.3 - i * 0.62 + n) * 1.8);
    for (const { lugares, x, y, n } of filas) {
      lugares.forEach((l, i) => {
        const px = x + i * PASO;
        const py = y + vaiven(i, n);
        const u = suave(l.cambio);
        if (u < 1) dibujar(hojas.menta, l.previa, px, py - u * 9, (1 - u) * l.visible);
        dibujar(hojas.menta, l.letra, px, py + (1 - u) * 9, u * l.visible);
      });
    }
    if (quieto) return;

    // Destello violeta que recorre los símbolos, como el de los objetos encantados.
    const largo = 330;
    const inicio = ((t * 95) % largo) - largo;
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = 1;
    for (let x = inicio; x < ancho; x += largo) {
      const veta = ctx.createLinearGradient(x, 0, x + largo * 0.94, largo * 0.34);
      for (const [donde, alfa] of [[0, 0], [0.38, 0], [0.5, 0.95], [0.62, 0], [1, 0]]) veta.addColorStop(donde, `rgba(181, 155, 255, ${alfa})`);
      ctx.fillStyle = veta;
      ctx.fillRect(0, 0, ancho, alto);
    }
    ctx.globalCompositeOperation = "source-over";

    for (const { lugares, x, y, n } of filas) {
      lugares.forEach((l, i) => {
        if (l.luz <= 0) return;
        const px = x + i * PASO;
        const py = y + vaiven(i, n);
        dibujar(hojas.halo, l.letra, px, py, l.luz * l.visible);
        dibujar(hojas.blanca, l.letra, px, py, l.luz * l.visible);
      });
    }

    for (const v of viajeras) {
      const u = v.t ** 1.5;
      const a = (1 - u) ** 2;
      const b = 2 * (1 - u) * u;
      ctx.save();
      ctx.translate(a * v.x0 + b * v.cx + u * u * v.x1, a * v.y0 + b * v.cy + u * u * v.fila.y);
      ctx.rotate(v.giro * (1 - u));
      dibujar(hojas.lila, v.letra, 0, 0, limitar(v.t * 5) * 0.85, 0.44 + u * 0.48);
      ctx.restore();
    }

    for (const nombre of nombres) {
      for (const letra of nombre.letras) {
        const falta = letra.sale - nombre.t;
        dibujar(hojas.menta, letra.vista, letra.x, letra.y, limitar(falta / 0.16 + 1) * limitar(nombre.t * 5), 0.92);
        dibujar(hojas.halo, letra.suya, letra.x, letra.y, limitar(1 - Math.abs(falta) / 0.3) * 0.9);
      }
    }
    ctx.globalAlpha = 1;
  };

  if (!quieto) {
    alPintar((dt, t) => {
      mover(dt);
      pintar(t);
    });
  }

  return {
    // `lugares` trae el centro del primer símbolo de cada fila que sigue sin ganador.
    medir({ densidad: d, ancho: w, alto: h, lugares, letras }) {
      [ancho, alto] = [w, h];
      lienzo.width = Math.round(w * d);
      lienzo.height = Math.round(h * d);
      if (d !== densidad || !hojas) {
        densidad = d;
        hojas = { menta: estampar("#35e6b4"), blanca: estampar("#ffffff"), halo: estampar("#c9b4ff", 12), lila: estampar("#b59bff") };
      }
      ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
      for (let i = filas.length - 1; i >= 0; i--) {
        const lugar = lugares.find(({ n }) => n === filas[i].n);
        if (lugar) Object.assign(filas[i], lugar);
        else filas.splice(i, 1);
      }
      letras.forEach((posiciones, i) => nombres[i]?.letras.forEach((letra, k) => ([letra.x, letra.y] = posiciones[k])));
      pintar(performance.now() / 1000);
    },
    traducir({ letras, fin }) {
      nombres.push({ t: 0, fin, letras: letras.map((letra) => ({ ...letra, vista: entero(26), espera: 0 })) });
    },
  };
};
