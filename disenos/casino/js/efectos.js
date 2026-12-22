import { celebrar, confeti as lanzarConfeti } from "./fuegos.js?v=23";
import { montar } from "./lienzos.js?v=23";
import { colgar } from "./motor-guirnalda.js?v=23";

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
  const COLORES = ["#9db4ff", "#35e6b4", "#35e6b4", "#ffffff"];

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

  let chispas = () => {};

  if (!document.body.dataset.estado) {
    const aviso = $("#aviso-config");
    if (aviso) aviso.hidden = false;
  }

  [ajustes, revelar, desplazamiento, descifrar, luces, foco, iman, guirnalda, fondo, arbol, cupones, cinta, barra, riel, confeti].forEach(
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
    const abanico = $("#cupones");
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
      if (texto) poner(texto, "fuga", limitar((alto * 0.38 - arriba(texto) - texto.offsetHeight) / (alto * 0.38), 0, 1));
      if (abanico) poner(abanico, "abre", suavizar(limitar((alto * 0.95 - arriba(abanico)) / (alto * 0.5), 0, 1)));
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
    addEventListener(
      "pointermove",
      ({ clientX, clientY }) => {
        luz.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;
        luz.classList.add("activo");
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
    const lienzo = $("#guirnalda");
    if (!lienzo) return;
    const pedir = montar("guirnalda", lienzo, { quieto: reducir });
    let ancho = 0;
    let focos = [];
    const medir = () => {
      if (raiz.clientWidth === ancho) return;
      ancho = raiz.clientWidth;
      ({ focos } = colgar(ancho));
      pedir("medir", { densidad: Math.min(devicePixelRatio || 1, 1.5), ancho, alto: 104 });
    };
    medir();
    addEventListener("resize", medir);
    if (reducir) return;
    alVer(lienzo, () => pedir("ver", true), () => pedir("ver", false));
    alDesplazar.push((y, delta) => y < 500 && pedir("empujar", limitar(delta * 2.4, -170, 170)));
    if (fino) {
      addEventListener(
        "pointermove",
        ({ pageY, clientX, movementX }) => pageY < 90 && Math.abs(movementX) > 2 && pedir("empujar", limitar(movementX * 4, -200, 200), clientX),
        { passive: true }
      );
    }
    addEventListener("click", ({ pageY, clientX, clientY }) => {
      const n = focos.findIndex(({ x, y }) => Math.hypot(x - clientX, y + 15 - pageY) < 20);
      if (n < 0) return;
      pedir("tocar", n);
      chispas(clientX, clientY, (n + 1) % COLORES.length);
    });
  }

  function fondo() {
    const lienzo = $("#fondo");
    if (!lienzo) return;
    const pedir = montar("fondo", lienzo, { quieto: reducir });
    const medir = () => pedir("medir", { densidad: Math.min(devicePixelRatio || 1, 1.5), ancho: innerWidth, alto: innerHeight });
    addEventListener("resize", medir);
    medir();
    if (reducir) return;
    chispas = (x, y, color) => pedir("chispas", x, y, color);
    // Las secciones con color propio tapan el fondo: si una cubre toda la pantalla, no hace falta dibujarlo.
    const opacas = $$("#como-participar, #bases, #en-vivo");
    let visible = null;
    const revisar = (y) => {
      pedir("desplazar", y);
      const ahora = !opacas.some((seccion) => {
        const { top, bottom } = seccion.getBoundingClientRect();
        return top <= 0 && bottom >= innerHeight;
      });
      if (ahora !== visible) pedir("ver", (visible = ahora));
    };
    alDesplazar.push(revisar);
    revisar(scrollY);
    if (fino) addEventListener("pointermove", ({ movementX }) => movementX && pedir("soplar", movementX * 0.02), { passive: true });
  }

  function arbol() {
    document.addEventListener("arbol:toque", ({ detail: { x, y } }) => {
      chispas(x, y, 1);
      celebrar();
    });
  }

  function cupones() {
    const zona = $("#cupones");
    if (!zona || reducir || !fino) return;
    const abanico = $(".cupones__abanico", zona);
    zona.addEventListener("pointermove", (evento) => {
      const caja = zona.getBoundingClientRect();
      const px = (evento.clientX - caja.left) / caja.width;
      const py = (evento.clientY - caja.top) / caja.height;
      zona.style.setProperty("--foil", (px * 2 - 1).toFixed(3));
      abanico.style.setProperty("--ry", `${((px - 0.5) * 18).toFixed(2)}deg`);
      abanico.style.setProperty("--rx", `${((0.5 - py) * 14).toFixed(2)}deg`);
    });
    zona.addEventListener("pointerleave", () => {
      zona.style.setProperty("--foil", "0");
      abanico.style.setProperty("--rx", "0deg");
      abanico.style.setProperty("--ry", "0deg");
    });
  }

  // Las cintas y la ruleta corren solas y aceleran mientras se desplaza la página.
  function cinta() {
    if (reducir) return;
    const piezas = [...$$(".cinta__pista").map((pista) => [pista, 7]), [$(".ruleta__disco"), 40]];
    let animaciones = [];
    let ritmo = 0;
    const calmar = (dt) => {
      ritmo *= Math.exp(-dt * 3.7);
      if (!animaciones.length) animaciones = piezas.flatMap(([pieza, tope]) => (pieza?.getAnimations?.() ?? []).map((animacion) => [animacion, tope]));
      if (ritmo < 0.01) ritmo = 0;
      for (const [animacion, tope] of animaciones) animacion.playbackRate = 1 + ritmo * (tope - 1);
      if (!ritmo) desactivar(calmar);
    };
    alDesplazar.push((y, delta) => {
      ritmo = Math.max(ritmo, limitar(Math.abs(delta) * 0.02, 0, 1));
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
        lanzarConfeti();
      },
      null,
      { threshold: 0.3 }
    );
  }
})();
