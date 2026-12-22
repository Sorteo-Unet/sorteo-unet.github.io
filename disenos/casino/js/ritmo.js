// Bucle único a la frecuencia máxima de la pantalla.
// Safari deja requestAnimationFrame en 60 aunque la pantalla dé 120, también dentro de un hilo. Con un reloj propio
// en un hilo aparte sí llega a 120, porque lo que dibuja el hilo no espera al resto de la página.
const RAPIDO = 1000 / 120;
const LENTO = 1000 / 60;
const HOLGURA = 1.5;

export const crearRitmo = (reloj = false) => {
  const cuadros = new Set();
  let paso = RAPIDO;
  let turno = 0;
  let andando = false;
  let previo = 0;
  let meta = 0;
  let atrasos = 0;
  let ahorra = false;
  let puntuales = 0;
  let intentos = 3;

  const girar = (marca) => {
    let t = marca;
    if (reloj) {
      const ahora = performance.now();
      meta += paso;
      if (meta < ahora - paso) {
        meta = ahora;
        puntuales = 0;
        // Si el equipo no da para 120, baja a 60 y más tarde lo vuelve a intentar.
        if (++atrasos > 90) paso = LENTO;
      } else {
        atrasos = Math.max(0, atrasos - 0.25);
        if (paso === LENTO && !ahorra && ++puntuales > 900 && intentos > 0) {
          paso = RAPIDO;
          intentos--;
          puntuales = 0;
        }
      }
      t = meta;
      turno = setTimeout(girar, Math.max(0, meta - performance.now()));
    } else turno = requestAnimationFrame(girar);
    const dt = Math.min(50, Math.max(0, t - previo)) / 1000;
    previo = t;
    for (const cuadro of cuadros) {
      try {
        cuadro(dt, t / 1000);
      } catch (error) {
        // Un dibujo que falla se retira; los demás siguen.
        cuadros.delete(cuadro);
        console.error(error);
      }
    }
  };

  return {
    poner(cuadro, encendido) {
      if (encendido) cuadros.add(cuadro);
      else cuadros.delete(cuadro);
      if (andando === cuadros.size > 0) return;
      andando = !andando;
      if (!andando) return reloj ? clearTimeout(turno) : cancelAnimationFrame(turno);
      previo = meta = performance.now();
      if (reloj) girar();
      else turno = requestAnimationFrame(girar);
    },
    // Acerca el reloj al refresco de la pantalla, para que cada cuadro caiga justo después de uno.
    sincronizar({ refresco, ahorro }) {
      if (!reloj) return;
      ahorra = ahorro;
      if (ahorro) paso = LENTO;
      const objetivo = refresco + HOLGURA - performance.timeOrigin;
      let desvio = (meta - objetivo) % RAPIDO;
      if (desvio > RAPIDO / 2) desvio -= RAPIDO;
      else if (desvio < -RAPIDO / 2) desvio += RAPIDO;
      meta -= desvio * 0.6;
    },
  };
};

// Mide en la página cuándo refresca la pantalla y si el equipo está ahorrando batería.
export const medirRefresco = (avisar) => {
  const marcas = [];
  const tomar = (t) => {
    marcas.push(t);
    if (marcas.length < 14) return requestAnimationFrame(tomar);
    const restos = marcas.map((m) => {
      const r = (m - marcas[0]) % RAPIDO;
      return r > RAPIDO / 2 ? r - RAPIDO : r;
    });
    const media = (marcas[13] - marcas[0]) / 13;
    avisar({ refresco: performance.timeOrigin + marcas[0] + Math.min(...restos), ahorro: media > 28 });
  };
  requestAnimationFrame(tomar);
};
