(() => {
  const raiz = document.documentElement;
  const $ = (selector, base = document) => base.querySelector(selector);
  const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];
  const CLAVE = "sorteo-animaciones";
  const guardado = (() => {
    try {
      return localStorage.getItem(CLAVE);
    } catch {
      return null;
    }
  })();
  const reducir = guardado === "pausa";
  const sistemaPideCalma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const azar = (min, max) => min + Math.random() * (max - min);
  const limitar = (valor, min, max) => Math.min(max, Math.max(min, valor));
  const COLORES = ["#ff4d5e", "#ffc83d", "#3df2a0", "#5cc8ff"];
  const VUELTA = Math.PI * 2;

  raiz.classList.add("js");
  raiz.classList.toggle("quieto", reducir);

  const tareas = new Set();
  let cuadro = 0;
  let previo = 0;
  const bucle = (ahora) => {
    const dt = Math.min(0.05, (ahora - previo) / 1000);
    previo = ahora;
    tareas.forEach((tarea) => tarea(dt, ahora / 1000));
    cuadro = tareas.size ? requestAnimationFrame(bucle) : 0;
  };
  const encender = () => {
    if (cuadro || !tareas.size || document.hidden) return;
    previo = performance.now();
    cuadro = requestAnimationFrame(bucle);
  };
  const activar = (tarea) => {
    tareas.add(tarea);
    encender();
  };
  const desactivar = (tarea) => tareas.delete(tarea);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return encender();
    cancelAnimationFrame(cuadro);
    cuadro = 0;
  });

  const alVer = (elementos, entrar, salir, opciones) => {
    const lista = [].concat(elementos).filter(Boolean);
    if (!("IntersectionObserver" in window)) return lista.forEach((elemento) => entrar(elemento, { unobserve() {} }));
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) entrar(entrada.target, observador);
        else if (salir) salir(entrada.target);
      });
    }, opciones);
    lista.forEach((elemento) => observador.observe(elemento));
  };

  const alDesplazar = [];
  let ultimoY = scrollY;
  addEventListener(
    "scroll",
    () => {
      const y = scrollY;
      const delta = y - ultimoY;
      ultimoY = y;
      alDesplazar.forEach((oyente) => oyente(y, delta));
    },
    { passive: true }
  );

  const brillo = (color, radio) => {
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = radio * 2;
    const ctx = lienzo.getContext("2d");
    const degradado = ctx.createRadialGradient(radio, radio, 0, radio, radio, radio);
    degradado.addColorStop(0, "#ffffff");
    degradado.addColorStop(0.22, `${color}dd`);
    degradado.addColorStop(1, `${color}00`);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, radio * 2, radio * 2);
    return lienzo;
  };

  let chispas = () => {};

  if (!document.body.dataset.estado) {
    const aviso = $("#aviso-config");
    if (aviso) aviso.hidden = false;
  }

  [ajustes, revelar, desplazamiento, descifrar, enigmas, luces, foco, iman, guirnalda, fondo, arbol, cupones, cinta, barra, riel, confeti].forEach(
    (efecto) => {
      try {
        efecto();
      } catch (error) {
        console.error(error);
      }
    }
  );

  function ajustes() {
    const cambiar = (valor) => {
      try {
        localStorage.setItem(CLAVE, valor);
        location.reload();
      } catch {
        if (valor !== "pausa") return;
        raiz.classList.add("quieto");
        tareas.clear();
      }
    };
    const boton = $("#alternar-animaciones");
    if (boton) {
      boton.hidden = false;
      boton.textContent = reducir ? "Activar animaciones" : "Pausar animaciones";
      boton.addEventListener("click", () => cambiar(reducir ? "activas" : "pausa"));
    }
    if (!sistemaPideCalma || guardado) return;
    const nota = document.createElement("div");
    const texto = document.createElement("span");
    const pausar = document.createElement("button");
    const dejar = document.createElement("button");
    nota.className = "aviso-movimiento";
    nota.setAttribute("role", "status");
    texto.textContent = "Esta página tiene animaciones.";
    pausar.type = dejar.type = "button";
    pausar.textContent = "Pausar";
    dejar.textContent = "Dejarlas";
    pausar.addEventListener("click", () => cambiar("pausa"));
    dejar.addEventListener("click", () => {
      try {
        localStorage.setItem(CLAVE, "activas");
      } catch {}
      nota.classList.remove("visible");
    });
    nota.append(texto, pausar, dejar);
    document.body.append(nota);
    setTimeout(() => nota.classList.add("visible"), 600);
    setTimeout(() => nota.classList.remove("visible"), 14000);
  }

  function revelar() {
    const elementos = $$("[data-revelar]");
    if (reducir) return elementos.forEach((elemento) => elemento.classList.add("visible"));
    alVer(
      elementos,
      (elemento, observador) => {
        elemento.classList.add("visible");
        observador.unobserve(elemento);
      },
      null,
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
  }

  function desplazamiento() {
    if (reducir) return;
    const piezas = $$("[data-scrub]");
    const texto = $(".portada__texto");
    const arbolito = $("#arbol");
    const abanico = $("#cupones");
    const ruleta = $(".vivo__ruleta");
    const ultimos = new Map();
    const suavizar = (x) => 1 - (1 - x) ** 3;
    const arriba = (elemento) => {
      let y = 0;
      for (let nodo = elemento; nodo; nodo = nodo.offsetParent) y += nodo.offsetTop;
      return y - scrollY;
    };
    const poner = (elemento, nombre, valor) => {
      const dato = valor.toFixed(3);
      const clave = ultimos.get(elemento) || ultimos.set(elemento, {}).get(elemento);
      if (clave[nombre] === dato) return;
      clave[nombre] = dato;
      elemento.style.setProperty(`--${nombre}`, dato);
    };
    let pendiente = false;
    const medir = () => {
      pendiente = false;
      const alto = innerHeight;
      for (const pieza of piezas) {
        poner(pieza, "p", suavizar(limitar((alto * 0.98 - arriba(pieza)) / (alto * 0.42), 0, 1)));
      }
      if (texto) poner(texto, "salida", limitar((alto * 0.38 - arriba(texto) - texto.offsetHeight) / (alto * 0.38), 0, 1));
      if (arbolito) poner(arbolito, "sube", limitar((alto * 0.3 - arriba(arbolito)) / (alto * 0.9), 0, 1));
      if (abanico) poner(abanico, "abre", suavizar(limitar((alto * 0.95 - arriba(abanico)) / (alto * 0.5), 0, 1)));
      if (ruleta) poner(ruleta, "vuelta", limitar((alto - arriba(ruleta)) / alto, -0.5, 2.5) * 0.45);
    };
    const pedir = () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(medir);
    };
    alDesplazar.push(pedir);
    addEventListener("resize", pedir);
    medir();
  }

  function descifrar() {
    if (reducir) return;
    const GLIFOS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&<>/";
    const correr = (elemento) => {
      const final = elemento.dataset.final || (elemento.dataset.final = elemento.textContent);
      const inicio = performance.now();
      const paso = (ahora) => {
        const avance = Math.min(1, (ahora - inicio) / 800);
        const fijos = Math.floor(avance * final.length);
        elemento.textContent = [...final]
          .map((caracter, i) => (i < fijos || caracter === " " ? caracter : GLIFOS[(Math.random() * GLIFOS.length) | 0]))
          .join("");
        if (avance < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    alVer(
      $$("[data-descifrar]"),
      (objetivo, observador) => {
        correr(objetivo);
        observador.unobserve(objetivo);
      },
      null,
      { threshold: 0.6 }
    );
  }

  function enigmas() {
    const celdas = $$("[data-enigma]");
    if (!celdas.length || reducir) return;
    const BLOQUES = "▓▒░█";
    let reloj = 0;
    const mezclar = () =>
      celdas.forEach((celda) => {
        celda.textContent = Array.from({ length: 11 }, () => BLOQUES[(Math.random() * BLOQUES.length) | 0]).join("");
      });
    alVer(
      $(".incognitas"),
      () => {
        reloj = reloj || setInterval(mezclar, 110);
      },
      () => {
        clearInterval(reloj);
        reloj = 0;
      }
    );
  }

  function luces() {
    if (!fino) return;
    $$("[data-luz]").forEach((tarjeta) =>
      tarjeta.addEventListener("pointermove", (evento) => {
        const caja = tarjeta.getBoundingClientRect();
        tarjeta.style.setProperty("--lx", `${evento.clientX - caja.left}px`);
        tarjeta.style.setProperty("--ly", `${evento.clientY - caja.top}px`);
      })
    );
  }

  function foco() {
    const luz = $(".foco");
    if (!luz || !fino) return;
    let pendiente = false;
    let x = 0;
    let y = 0;
    addEventListener(
      "pointermove",
      (evento) => {
        x = evento.clientX;
        y = evento.clientY;
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(() => {
          pendiente = false;
          luz.style.setProperty("--mx", `${x}px`);
          luz.style.setProperty("--my", `${y}px`);
          luz.classList.add("activo");
        });
      },
      { passive: true }
    );
    raiz.addEventListener("pointerleave", () => luz.classList.remove("activo"));
  }

  function iman() {
    if (!fino || reducir) return;
    $$(".boton").forEach((boton) => {
      boton.addEventListener("pointermove", (evento) => {
        const caja = boton.getBoundingClientRect();
        boton.style.setProperty("--ix", `${(((evento.clientX - caja.left) / caja.width - 0.5) * 12).toFixed(1)}px`);
        boton.style.setProperty("--iy", `${(((evento.clientY - caja.top) / caja.height - 0.5) * 8).toFixed(1)}px`);
      });
      boton.addEventListener("pointerleave", () => {
        boton.style.setProperty("--ix", "0px");
        boton.style.setProperty("--iy", "0px");
      });
    });
  }

  function guirnalda() {
    const svg = $("#guirnalda");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const nodo = (nombre, atributos = {}) => {
      const elemento = document.createElementNS(NS, nombre);
      for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
      return elemento;
    };
    let focos = [];
    let ancho = 0;
    let estrenada = false;

    const oscilar = (dt) => {
      let energia = 0;
      for (const foco of focos) {
        foco.velocidad += (-90 * foco.angulo - 5.5 * foco.velocidad) * dt;
        foco.angulo += foco.velocidad * dt;
        energia += Math.abs(foco.angulo) + Math.abs(foco.velocidad) * 0.1;
        foco.grupo.setAttribute("transform", `rotate(${foco.angulo.toFixed(2)} ${foco.x.toFixed(1)} ${foco.y.toFixed(1)})`);
      }
      if (energia < 0.04 * focos.length) desactivar(oscilar);
    };
    const empujar = (fuerza, cerca) => {
      if (reducir) return;
      for (const foco of focos) {
        if (cerca !== undefined && Math.abs(foco.x - cerca) > 70) continue;
        foco.velocidad += fuerza * azar(0.6, 1.4);
      }
      activar(oscilar);
    };

    const construir = () => {
      const nuevo = raiz.clientWidth;
      if (nuevo === ancho) return;
      ancho = nuevo;
      const apagada = !estrenada && !reducir;
      const tramos = Math.max(2, Math.round(ancho / 210));
      const paso = (ancho + 40) / tramos;
      const defs = nodo("defs");
      COLORES.forEach((color, i) => {
        const degradado = nodo("radialGradient", { id: `luz-${i}` });
        degradado.append(
          nodo("stop", { offset: 0, "stop-color": color, "stop-opacity": 0.8 }),
          nodo("stop", { offset: 1, "stop-color": color, "stop-opacity": 0 })
        );
        defs.append(degradado);
      });
      const piezas = [];
      let trazo = "M-20,8";
      focos = [];
      for (let i = 0; i < tramos; i++) {
        const x0 = -20 + i * paso;
        const x2 = x0 + paso;
        const y0 = i % 2 ? 12 : 8;
        const y2 = i % 2 ? 8 : 12;
        const x1 = (x0 + x2) / 2;
        const y1 = 56;
        trazo += ` Q${x1.toFixed(1)},${y1} ${x2.toFixed(1)},${y2}`;
        for (const t of [0.2, 0.4, 0.6, 0.8]) {
          const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t ** 2 * x2;
          const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t ** 2 * y2;
          const n = focos.length;
          const color = n % COLORES.length;
          const grupo = nodo("g", { class: apagada ? "bombillo apagado" : "bombillo" });
          const luz = nodo("g", { class: "bombillo__luz" });
          grupo.style.setProperty("--n", n);
          grupo.style.setProperty("--par", n % 2);
          grupo.style.setProperty("--d", `${((n * 0.37) % 2).toFixed(2)}s`);
          luz.append(
            nodo("ellipse", { class: "bombillo__halo", cx: x.toFixed(1), cy: (y + 15).toFixed(1), rx: 18, ry: 21, fill: `url(#luz-${color})` }),
            nodo("ellipse", { class: "bombillo__vidrio", cx: x.toFixed(1), cy: (y + 15).toFixed(1), rx: 6, ry: 9, fill: COLORES[color] })
          );
          grupo.append(nodo("rect", { class: "guirnalda__base", x: (x - 4).toFixed(1), y: (y - 1).toFixed(1), width: 8, height: 8, rx: 2 }), luz);
          piezas.push(grupo);
          focos.push({ grupo, x, y, color, angulo: reducir ? 0 : azar(-16, 16), velocidad: 0 });
        }
      }
      svg.setAttribute("viewBox", `0 0 ${ancho} 72`);
      svg.replaceChildren(defs, nodo("path", { class: "guirnalda__cable", d: trazo }), ...piezas);
      if (apagada) focos.forEach((foco, i) => setTimeout(() => foco.grupo.classList.remove("apagado"), 250 + i * 55));
      estrenada = true;
      if (!reducir) activar(oscilar);
    };

    alDesplazar.push((y, delta) => {
      if (y < 500) empujar(limitar(delta * 2.4, -170, 170));
    });
    if (fino) {
      addEventListener(
        "pointermove",
        (evento) => {
          if (evento.clientY + scrollY < 90 && Math.abs(evento.movementX) > 2) empujar(limitar(evento.movementX * 4, -200, 200), evento.clientX);
        },
        { passive: true }
      );
    }
    svg.addEventListener("click", (evento) => {
      const grupo = evento.target.closest(".bombillo");
      const foco = focos.find((candidato) => candidato.grupo === grupo);
      if (!foco) return;
      foco.color = (foco.color + 1) % COLORES.length;
      $(".bombillo__vidrio", grupo).setAttribute("fill", COLORES[foco.color]);
      $(".bombillo__halo", grupo).setAttribute("fill", `url(#luz-${foco.color})`);
      foco.velocidad += azar(180, 300) * (Math.random() < 0.5 ? -1 : 1);
      if (!reducir) activar(oscilar);
      chispas(evento.clientX, evento.clientY, foco.color);
    });
    if (!reducir) {
      const MODOS = ["", "ola", "alterno"];
      let modo = 0;
      setInterval(() => {
        modo = (modo + 1) % MODOS.length;
        svg.dataset.modo = MODOS[modo];
      }, 9000);
    }
    construir();
    addEventListener("resize", construir);
  }

  function fondo() {
    const lienzo = $("#fondo");
    if (!lienzo) return;
    const ctx = lienzo.getContext("2d");
    const brillos = COLORES.map((color) => brillo(color, 24));
    const bruma = brillo("#ffffff", 32);
    const MARGEN = 320;
    const CAPAS = [
      { por: 26000, tope: 46, radio: [0.6, 1.4], caida: [10, 24], alfa: [0.25, 0.5], paralaje: 0.04 },
      { por: 52000, tope: 24, radio: [1.4, 2.4], caida: [24, 44], alfa: [0.3, 0.6], paralaje: 0.1 },
      { por: 190000, tope: 7, radio: [6, 11], caida: [46, 72], alfa: [0.07, 0.15], paralaje: 0.24 },
    ];
    const DIRECCIONES = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    let ancho = 0;
    let alto = 0;
    let densidad = 1;
    let capa = null;
    let pistas = [];
    let copos = [];
    let destellos = [];
    let vivas = [];
    let viento = 0;
    let fluido = true;
    let muestras = 0;
    let acumulado = 0;

    const copo = (nivel, arriba) => ({
      nivel,
      x: azar(0, ancho),
      y: arriba ? -14 : azar(0, alto),
      radio: azar(...nivel.radio),
      caida: azar(...nivel.caida),
      alfa: azar(...nivel.alfa),
      fase: azar(0, VUELTA),
    });

    const trazar = () => {
      const paso = 36;
      const extension = alto + MARGEN;
      const cantidad = Math.round(limitar((ancho * extension) / 70000, 8, 26));
      pistas = [];
      for (let n = 0; n < cantidad; n++) {
        let x = Math.round(azar(0, ancho) / paso) * paso;
        let y = Math.round(azar(0, extension) / paso) * paso;
        let direccion = ((Math.random() * 4) | 0) * 2;
        const puntos = [[x, y]];
        const tramos = 3 + ((Math.random() * 4) | 0);
        for (let t = 0; t < tramos; t++) {
          const recto = direccion % 2 === 0;
          const largo = (recto ? 3 + ((Math.random() * 6) | 0) : 1 + ((Math.random() * 2) | 0)) * paso;
          x += DIRECCIONES[direccion][0] * largo;
          y += DIRECCIONES[direccion][1] * largo;
          puntos.push([x, y]);
          direccion = (direccion + (Math.random() < 0.5 ? 1 : 7)) % 8;
        }
        const largos = [0];
        for (let i = 1; i < puntos.length; i++) {
          largos.push(largos[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
        }
        const total = largos[largos.length - 1];
        pistas.push({ puntos, largos, total, s: azar(0, total), paso: azar(70, 150), espera: azar(0, 4), color: n % COLORES.length, llego: false });
      }
      capa = document.createElement("canvas");
      capa.width = Math.round(ancho * densidad);
      capa.height = Math.round(extension * densidad);
      const pincel = capa.getContext("2d");
      pincel.scale(densidad, densidad);
      pincel.lineWidth = 2;
      pincel.lineJoin = "round";
      pincel.lineCap = "round";
      pincel.strokeStyle = "rgba(64, 104, 196, 0.24)";
      pincel.fillStyle = "#070b18";
      for (const { puntos } of pistas) {
        pincel.beginPath();
        puntos.forEach(([px, py], i) => (i ? pincel.lineTo(px, py) : pincel.moveTo(px, py)));
        pincel.stroke();
        for (const [px, py] of [puntos[0], puntos[puntos.length - 1]]) {
          pincel.beginPath();
          pincel.arc(px, py, 5, 0, VUELTA);
          pincel.fill();
          pincel.stroke();
        }
      }
    };

    const posicion = ({ puntos, largos }, s) => {
      let i = 1;
      while (i < largos.length - 1 && largos[i] < s) i++;
      const f = limitar((s - largos[i - 1]) / (largos[i] - largos[i - 1] || 1), 0, 1);
      return [puntos[i - 1][0] + (puntos[i][0] - puntos[i - 1][0]) * f, puntos[i - 1][1] + (puntos[i][1] - puntos[i - 1][1]) * f];
    };

    const pintar = (dt) => {
      if (muestras < 90) {
        acumulado += dt;
        if (++muestras === 90 && acumulado / 90 > 0.024) {
          fluido = false;
          copos = copos.filter((_, i) => i % 2 === 0);
        }
      }
      const corrimiento = Math.min(MARGEN, scrollY * 0.07);
      ctx.clearRect(0, 0, ancho, alto);
      if (capa) ctx.drawImage(capa, 0, -corrimiento, ancho, alto + MARGEN);

      ctx.save();
      ctx.translate(0, -corrimiento);
      ctx.globalCompositeOperation = "lighter";
      for (const pista of pistas) {
        if (pista.espera > 0) {
          pista.espera -= dt;
          continue;
        }
        pista.s += pista.paso * dt;
        if (!pista.llego && pista.s >= pista.total) {
          pista.llego = true;
          const [x, y] = pista.puntos[pista.puntos.length - 1];
          destellos.push({ x, y, vida: 1, color: pista.color });
        }
        if (pista.s > pista.total + 60) {
          pista.s = 0;
          pista.llego = false;
          pista.espera = azar(0.6, 5);
          continue;
        }
        ctx.fillStyle = COLORES[pista.color];
        for (let k = 0; k < 6; k++) {
          const s = pista.s - k * 9;
          if (s < 0 || s > pista.total) continue;
          const [x, y] = posicion(pista, s);
          ctx.globalAlpha = 0.9 - k * 0.15;
          ctx.beginPath();
          ctx.arc(x, y, 2.6 - k * 0.3, 0, VUELTA);
          ctx.fill();
          if (!k && fluido) ctx.drawImage(brillos[pista.color], x - 15, y - 15, 30, 30);
        }
      }
      destellos = destellos.filter((destello) => (destello.vida -= dt * 1.6) > 0);
      ctx.lineWidth = 2;
      for (const destello of destellos) {
        ctx.globalAlpha = destello.vida;
        ctx.strokeStyle = COLORES[destello.color];
        ctx.beginPath();
        ctx.arc(destello.x, destello.y, 5 + (1 - destello.vida) * 18, 0, VUELTA);
        ctx.stroke();
      }
      ctx.restore();

      ctx.globalCompositeOperation = "lighter";
      vivas = vivas.filter((chispa) => (chispa.vida -= dt * 1.5) > 0);
      for (const chispa of vivas) {
        chispa.vy += 520 * dt;
        chispa.x += chispa.vx * dt;
        chispa.y += chispa.vy * dt;
        ctx.globalAlpha = chispa.vida;
        ctx.drawImage(brillos[chispa.color], chispa.x - 7, chispa.y - 7, 14, 14);
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#ffffff";
      viento *= 0.96;
      for (const c of copos) {
        c.fase += dt * 0.9;
        c.y += c.caida * dt;
        c.x += (Math.sin(c.fase) * 9 + viento * c.nivel.paralaje * 40) * dt;
        if (c.y > alto + 14) Object.assign(c, copo(c.nivel, true));
        else if (c.y < -16) c.y += alto + 28;
        if (c.x < -14) c.x += ancho + 28;
        else if (c.x > ancho + 14) c.x -= ancho + 28;
        ctx.globalAlpha = c.alfa;
        if (c.radio > 4) {
          ctx.drawImage(bruma, c.x - c.radio, c.y - c.radio, c.radio * 2, c.radio * 2);
        } else {
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.radio, 0, VUELTA);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const ajustar = () => {
      const cambioAncho = innerWidth !== ancho;
      const cambioAlto = Math.abs(innerHeight - alto) > 140;
      ancho = innerWidth;
      alto = innerHeight;
      densidad = Math.min(devicePixelRatio || 1, fino ? 2 : 1.5);
      lienzo.width = Math.round(ancho * densidad);
      lienzo.height = Math.round(alto * densidad);
      ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
      if (cambioAncho || cambioAlto || !capa) {
        trazar();
        copos = reducir
          ? []
          : CAPAS.flatMap((nivel) =>
              Array.from({ length: Math.min(nivel.tope, Math.round((ancho * alto) / nivel.por)) }, () => copo(nivel, false))
            );
      }
      if (reducir) ctx.drawImage(capa, 0, 0, ancho, alto + MARGEN);
    };

    chispas = (x, y, color) => {
      if (reducir) return;
      for (let i = 0; i < 18; i++) vivas.push({ x, y, vx: azar(-170, 170), vy: azar(-240, 30), vida: azar(0.5, 1), color });
    };
    alDesplazar.push((y, delta) => {
      for (const c of copos) c.y -= delta * c.nivel.paralaje;
    });
    if (fino) addEventListener("pointermove", (evento) => (viento = limitar(viento + evento.movementX * 0.02, -3, 3)), { passive: true });
    addEventListener("resize", ajustar);
    ajustar();
    if (!reducir) activar(pintar);
  }

  function fuegos() {
    const PALETAS = [
      ["#ff4d5e", "#ffb3ba"],
      ["#ffc83d", "#fff0c2"],
      ["#3df2a0", "#b8ffe0"],
      ["#5cc8ff", "#d6f1ff"],
      ["#b98cff", "#ffffff"],
      ["#ff8a3d", "#ffe3a3"],
    ];
    const GRAVEDAD = 900;
    let activo = false;

    return () => {
      if (activo || reducir) return false;
      activo = true;
      const ancho = innerWidth;
      const alto = innerHeight;
      const densidad = Math.min(devicePixelRatio || 1, fino ? 2 : 1.5);
      const velo = document.createElement("div");
      const saludo = document.createElement("div");
      const lienzo = document.createElement("canvas");
      velo.className = "fuegos-velo";
      saludo.className = "fuegos-saludo";
      saludo.textContent = "¡Feliz Navidad!";
      Object.assign(lienzo.style, { position: "fixed", inset: "0", width: "100%", height: "100%", zIndex: "26", pointerEvents: "none" });
      lienzo.width = Math.round(ancho * densidad);
      lienzo.height = Math.round(alto * densidad);
      document.body.append(velo, lienzo, saludo);
      requestAnimationFrame(() => velo.classList.add("visible"));
      const ctx = lienzo.getContext("2d");
      ctx.scale(densidad, densidad);

      const total = fino ? 18 : 13;
      const porEstallido = fino ? 110 : 72;
      const destello = brillo("#ffffff", 48);
      let cohetes = [];
      let particulas = [];
      let fogonazos = [];
      let lanzados = 0;
      let reloj = 0;
      let proximo = 0.15;
      let saludado = false;

      const lanzar = () => {
        const meta = azar(alto * 0.14, alto * 0.5);
        cohetes.push({
          x: azar(ancho * 0.12, ancho * 0.88),
          y: alto + 8,
          vx: azar(-45, 45),
          vy: -Math.sqrt(2 * GRAVEDAD * (alto - meta)),
          paleta: PALETAS[(Math.random() * PALETAS.length) | 0],
          tipo: (Math.random() * 3) | 0,
        });
        lanzados++;
      };
      const estallar = (cohete) => {
        const giro = azar(0, VUELTA);
        for (let i = 0; i < porEstallido; i++) {
          const angulo = giro + (i / porEstallido) * VUELTA + azar(-0.05, 0.05);
          const fuerza = cohete.tipo === 1 ? azar(215, 245) : azar(40, 270);
          particulas.push({
            x: cohete.x,
            y: cohete.y,
            vx: Math.cos(angulo) * fuerza,
            vy: Math.sin(angulo) * fuerza,
            vida: 1,
            ritmo: azar(0.5, 0.9),
            color: cohete.paleta[i % 2],
            titila: cohete.tipo === 2,
          });
        }
        fogonazos.push({ x: cohete.x, y: cohete.y, vida: 1 });
      };

      const paso = (dt) => {
        reloj += dt;
        if (lanzados < total && reloj >= proximo) {
          lanzar();
          if (lanzados < total && Math.random() < 0.35) lanzar();
          proximo = reloj + azar(0.22, 0.55);
        }
        if (!saludado && reloj > 1.1) {
          saludado = true;
          saludo.classList.add("visible");
          setTimeout(() => saludo.classList.remove("visible"), 3600);
        }

        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
        ctx.fillRect(0, 0, ancho, alto);
        ctx.globalCompositeOperation = "lighter";

        cohetes = cohetes.filter((cohete) => {
          cohete.vy += GRAVEDAD * dt;
          cohete.x += cohete.vx * dt;
          cohete.y += cohete.vy * dt;
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#fff6d6";
          ctx.beginPath();
          ctx.arc(cohete.x, cohete.y, 2.4, 0, VUELTA);
          ctx.fill();
          if (cohete.vy < -60) return true;
          estallar(cohete);
          return false;
        });

        fogonazos = fogonazos.filter((fogonazo) => (fogonazo.vida -= dt * 3.2) > 0);
        for (const fogonazo of fogonazos) {
          const lado = 150 * (1.4 - fogonazo.vida);
          ctx.globalAlpha = fogonazo.vida * 0.55;
          ctx.drawImage(destello, fogonazo.x - lado, fogonazo.y - lado, lado * 2, lado * 2);
        }

        const freno = 1 - 1.5 * dt;
        particulas = particulas.filter((particula) => (particula.vida -= dt * particula.ritmo) > 0);
        for (const particula of particulas) {
          particula.vx *= freno;
          particula.vy = particula.vy * freno + 190 * dt;
          particula.x += particula.vx * dt;
          particula.y += particula.vy * dt;
          const lado = 1.3 + particula.vida * 1.7;
          let alfa = particula.vida < 0.35 ? particula.vida / 0.35 : 1;
          if (particula.titila && Math.random() < 0.4) alfa *= 0.25;
          ctx.globalAlpha = alfa;
          ctx.fillStyle = particula.color;
          ctx.fillRect(particula.x - lado / 2, particula.y - lado / 2, lado, lado);
        }

        if (lanzados < total || cohetes.length || particulas.length) return;
        desactivar(paso);
        velo.classList.remove("visible");
        setTimeout(() => {
          velo.remove();
          lienzo.remove();
          saludo.remove();
          activo = false;
        }, 700);
      };
      activar(paso);
      return true;
    };
  }

  function arbol() {
    const contenedor = $("#arbol");
    if (!contenedor) return;
    const escena = $(".arbol__escena", contenedor);
    const lienzo = $("#helice", contenedor);
    const pista = $(".arbol__pista");
    const lanzarFuegos = fuegos();
    const encendido = performance.now() / 1000 + 0.45;
    let impulso = 0;
    let estallido = [];
    let toques = 0;
    let ultimoToque = 0;
    let relojPista = 0;
    let aLaVista = false;

    contenedor.addEventListener("click", (evento) => {
      if (reducir) return;
      const ahora = performance.now();
      toques = ahora - ultimoToque < 550 ? toques + 1 : 1;
      ultimoToque = ahora;
      contenedor.classList.remove("ola");
      void contenedor.offsetWidth;
      contenedor.classList.add("ola");

      const disparo = toques >= 6 && lanzarFuegos();
      if (disparo) toques = 0;
      if (pista) {
        clearTimeout(relojPista);
        if (disparo) pista.textContent = "¡Fuegos artificiales!";
        else if (toques >= 2) pista.textContent = `Más rápido ×${toques}`;
        pista.classList.toggle("combo", disparo || toques >= 2);
        relojPista = setTimeout(() => {
          pista.textContent = "Tócalo rápido muchas veces";
          pista.classList.remove("combo");
        }, 2600);
      }

      if (!lienzo) return;
      impulso = 1;
      const caja = lienzo.getBoundingClientRect();
      const cantidad = Math.min(60, 22 + toques * 6);
      for (let i = 0; i < cantidad; i++) {
        estallido.push({
          x: evento.clientX - caja.left,
          y: evento.clientY - caja.top,
          vx: azar(-170, 170) * (1 + toques * 0.12),
          vy: azar(-240, 40) * (1 + toques * 0.12),
          vida: azar(0.5, 1),
          tono: (Math.random() * 4) | 0,
        });
      }
    });

    if (fino && !reducir) {
      const zona = $(".portada");
      zona.addEventListener("pointermove", (evento) => {
        const caja = contenedor.getBoundingClientRect();
        const dx = limitar((evento.clientX - caja.left - caja.width / 2) / innerWidth, -0.5, 0.5);
        const dy = limitar((evento.clientY - caja.top - caja.height / 2) / innerHeight, -0.5, 0.5);
        escena.style.setProperty("--ry", `${(dx * 26).toFixed(2)}deg`);
        escena.style.setProperty("--rx", `${(-dy * 16).toFixed(2)}deg`);
      });
      zona.addEventListener("pointerleave", () => {
        escena.style.setProperty("--rx", "0deg");
        escena.style.setProperty("--ry", "0deg");
      });
    }

    if (!lienzo || reducir) return;
    const ctx = lienzo.getContext("2d");
    const TONOS = ["#ff4d5e", "#ffc83d", "#3df2a0", "#5cc8ff", "#fff0c2", "#fff0c2", "#fff0c2"];
    const brillos = TONOS.map((tono) => brillo(tono, 20));
    const cantidad = fino ? 150 : 96;
    const particulas = Array.from({ length: cantidad }, (_, i) => ({
      u: i / cantidad,
      fase: azar(0, VUELTA),
      tono: (Math.random() * TONOS.length) | 0,
      radio: azar(0.8, 1.9),
    }));
    let ancho = 0;
    let alto = 0;
    let giro = 0;

    const ajustar = () => {
      const densidad = Math.min(devicePixelRatio || 1, 2);
      ancho = lienzo.offsetWidth;
      alto = lienzo.offsetHeight;
      lienzo.width = Math.round(ancho * densidad);
      lienzo.height = Math.round(alto * densidad);
      ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
    };

    const pintar = (dt, t) => {
      ctx.clearRect(0, 0, ancho, alto);
      const escala = ancho / 432;
      const opacidad = limitar((t - encendido - 1.5) / 1.2, 0, 1);
      impulso *= 0.965;
      giro += dt * (0.55 + impulso * 6);
      ctx.globalCompositeOperation = "lighter";
      if (opacidad > 0) {
        for (const p of particulas) {
          p.u += dt * 0.018;
          if (p.u > 1) p.u -= 1;
          const angulo = p.u * 5.5 * VUELTA + giro;
          const radio = 12 + p.u * 196;
          const x3 = Math.cos(angulo) * radio;
          const z3 = Math.sin(angulo) * radio;
          const perspectiva = 1 / (1 - z3 / 1100);
          const x = (216 + x3 * perspectiva) * escala;
          const y = (80 + p.u * 292 + z3 * 0.1) * escala;
          const frente = z3 > 0;
          const titilar = 0.55 + 0.45 * Math.sin(t * 3 + p.fase);
          const lado = p.radio * (frente ? 5.4 : 3.2) * escala * perspectiva * (1 + impulso * 0.7);
          ctx.globalAlpha = opacidad * titilar * (frente ? 0.95 : 0.3);
          ctx.drawImage(brillos[p.tono], x - lado, y - lado, lado * 2, lado * 2);
        }
      }
      estallido = estallido.filter((chispa) => (chispa.vida -= dt * 1.4) > 0);
      for (const chispa of estallido) {
        chispa.vy += 520 * dt;
        chispa.x += chispa.vx * dt;
        chispa.y += chispa.vy * dt;
        ctx.globalAlpha = chispa.vida;
        ctx.drawImage(brillos[chispa.tono], chispa.x - 8, chispa.y - 8, 16, 16);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    };

    alVer(
      contenedor,
      () => {
        aLaVista = true;
        ajustar();
        activar(pintar);
      },
      () => {
        aLaVista = false;
        desactivar(pintar);
      }
    );
    alDesplazar.push((y, delta) => {
      if (aLaVista) impulso = Math.min(1, impulso + Math.abs(delta) * 0.003);
    });
    addEventListener("resize", ajustar);
  }

  function cupones() {
    const zona = $("#cupones");
    if (!zona || reducir) return;
    const abanico = $(".cupones__abanico", zona);
    let apuntando = false;
    const flotar = (dt, t) => {
      if (apuntando) return;
      const caja = zona.getBoundingClientRect();
      const avance = limitar(1 - (caja.top + caja.height / 2) / innerHeight, 0, 1);
      zona.style.setProperty("--foil", `${(avance * 120 + Math.sin(t * 0.6) * 18).toFixed(1)}%`);
      zona.style.setProperty("--sx", `${(25 + avance * 50).toFixed(1)}%`);
    };
    alVer(
      zona,
      () => activar(flotar),
      () => desactivar(flotar)
    );
    if (!fino) return;
    zona.addEventListener("pointermove", (evento) => {
      apuntando = true;
      const caja = zona.getBoundingClientRect();
      const px = (evento.clientX - caja.left) / caja.width;
      const py = (evento.clientY - caja.top) / caja.height;
      zona.style.setProperty("--foil", `${(px * 100).toFixed(1)}%`);
      zona.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
      zona.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
      abanico.style.setProperty("--ry", `${((px - 0.5) * 18).toFixed(2)}deg`);
      abanico.style.setProperty("--rx", `${((0.5 - py) * 14).toFixed(2)}deg`);
    });
    zona.addEventListener("pointerleave", () => {
      apuntando = false;
      abanico.style.setProperty("--rx", "0deg");
      abanico.style.setProperty("--ry", "0deg");
    });
  }

  function cinta() {
    if (reducir) return;
    const pistas = $$(".cinta__pista");
    let animaciones = [];
    let ritmo = 1;
    const calmar = () => {
      ritmo += (1 - ritmo) * 0.06;
      if (!animaciones.length) animaciones = pistas.flatMap((pista) => (pista.getAnimations ? pista.getAnimations() : []));
      for (const animacion of animaciones) animacion.playbackRate = ritmo;
      if (Math.abs(ritmo - 1) < 0.02) desactivar(calmar);
    };
    alDesplazar.push((y, delta) => {
      ritmo = Math.max(ritmo, limitar(1 + Math.abs(delta) * 0.12, 1, 7));
      activar(calmar);
    });
  }

  function barra() {
    const barraFija = $("#barra");
    const ancla = $(".accion");
    if (!barraFija || !ancla) return;
    alVer(
      ancla,
      () => barraFija.classList.remove("visible"),
      (elemento) => barraFija.classList.toggle("visible", elemento.getBoundingClientRect().top < 0)
    );
  }

  function riel() {
    const via = $("#riel");
    const principal = $("main");
    if (!via || !principal) return;
    let nodos = [];
    const recorrido = () => Math.max(1, raiz.scrollHeight - innerHeight);
    const medir = (y) => {
      const avance = limitar(y / recorrido(), 0, 1);
      via.style.setProperty("--avance", avance.toFixed(4));
      via.style.setProperty("--y", `${(avance * innerHeight).toFixed(1)}px`);
      via.classList.toggle("activo", y > 160);
      for (const { nodo, posicion } of nodos) nodo.classList.toggle("encendido", avance >= posicion);
    };
    const ubicar = () => {
      nodos.forEach(({ nodo }) => nodo.remove());
      nodos = $$(".seccion", principal)
        .filter((seccion) => !seccion.hidden)
        .map((seccion) => {
          const posicion = limitar((principal.offsetTop + seccion.offsetTop - innerHeight * 0.5) / recorrido(), 0, 1);
          const nodo = document.createElement("span");
          nodo.className = "riel__nodo";
          nodo.style.transform = `translate3d(0, ${(posicion * innerHeight).toFixed(1)}px, 0)`;
          via.append(nodo);
          return { nodo, posicion };
        });
      medir(scrollY);
    };
    alDesplazar.push(medir);
    addEventListener("resize", ubicar);
    if ("ResizeObserver" in window) new ResizeObserver(ubicar).observe(principal);
    ubicar();
  }

  function confeti() {
    const seccion = $("#ganadores");
    if (!seccion || seccion.hidden || reducir) return;
    alVer(
      seccion,
      (elemento, observador) => {
        observador.unobserve(elemento);
        const lienzo = document.createElement("canvas");
        const densidad = Math.min(devicePixelRatio || 1, 2);
        const ancho = innerWidth;
        const alto = innerHeight;
        Object.assign(lienzo.style, { position: "fixed", inset: "0", width: "100%", height: "100%", zIndex: "25", pointerEvents: "none" });
        lienzo.width = Math.round(ancho * densidad);
        lienzo.height = Math.round(alto * densidad);
        document.body.append(lienzo);
        const ctx = lienzo.getContext("2d");
        ctx.scale(densidad, densidad);
        const tonos = [...COLORES, "#ffffff"];
        const piezas = Array.from({ length: 140 }, () => ({
          x: ancho / 2 + azar(-60, 60),
          y: alto * 0.6,
          vx: azar(-520, 520),
          vy: azar(-1000, -320),
          giro: azar(0, VUELTA),
          vuelta: azar(-9, 9),
          ancho: azar(6, 12),
          alto: azar(8, 16),
          color: tonos[(Math.random() * tonos.length) | 0],
        }));
        let vida = 0;
        const caer = (dt) => {
          vida += dt;
          ctx.clearRect(0, 0, ancho, alto);
          ctx.globalAlpha = limitar(3.2 - vida, 0, 1);
          for (const pieza of piezas) {
            pieza.vy += 1500 * dt;
            pieza.vx *= 0.992;
            pieza.x += pieza.vx * dt;
            pieza.y += pieza.vy * dt;
            pieza.giro += pieza.vuelta * dt;
            ctx.save();
            ctx.translate(pieza.x, pieza.y);
            ctx.rotate(pieza.giro);
            ctx.fillStyle = pieza.color;
            ctx.fillRect(-pieza.ancho / 2, -pieza.alto / 2, pieza.ancho, pieza.alto * Math.abs(Math.cos(pieza.giro * 1.3)) + 1);
            ctx.restore();
          }
          if (vida > 3.4) {
            desactivar(caer);
            lienzo.remove();
          }
        };
        activar(caer);
      },
      null,
      { threshold: 0.3 }
    );
  }
})();
