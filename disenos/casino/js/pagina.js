import { SORTEO as config } from "../../../config.js?v=26";

(() => {
  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];
  const crear = (etiqueta, clase, texto) => {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto != null) elemento.textContent = texto;
    return elemento;
  };
  const dos = (numero) => String(numero).padStart(2, "0");

  const ZONA = "America/Caracas";
  const apertura = new Date(config.apertura || 0);
  const cierre = new Date(config.cierre);
  const sorteo = new Date(config.sorteo);
  const vencimiento = new Date(config.vencimientoCupon);
  const simulado = new URLSearchParams(location.search).get("ahora");
  const desfase = simulado && !Number.isNaN(Date.parse(simulado)) ? Date.parse(simulado) - Date.now() : 0;
  const ahora = () => new Date(Date.now() + desfase);

  const partes = (fecha, opciones) =>
    Object.fromEntries(
      new Intl.DateTimeFormat("es-VE", { timeZone: ZONA, ...opciones })
        .formatToParts(fecha)
        .map(({ type, value }) => [type, value])
    );
  const dia = (fecha, { anio = false, semana = true } = {}) => {
    const p = partes(fecha, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return `${semana ? `${p.weekday} ` : ""}${p.day} de ${p.month}${anio ? ` de ${p.year}` : ""}`;
  };
  const hora = (fecha) => {
    const p = partes(fecha, { hour: "numeric", minute: "2-digit", hour12: true });
    const tarde = /^p/i.test(p.dayPeriod);
    return p.hour === "12" && p.minute === "00" && tarde
      ? "12:00 del mediodía"
      : `${p.hour}:${p.minute} ${p.dayPeriod}`.replace(/\s+/g, "\u00a0");
  };
  const momento = (fecha, opciones) => `${dia(fecha, opciones)} a las ${hora(fecha)}`;
  const mesCorto = (fecha) => partes(fecha, { month: "short" }).month.replace(".", "");
  const fechaCorta = (fecha) => {
    const p = partes(fecha, { day: "2-digit", year: "numeric" });
    return `${p.day} · ${mesCorto(fecha).toUpperCase()} · ${p.year}`;
  };
  const enumerar = (lista) =>
    lista.length < 2 ? lista.join("") : `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;
  const iniciales = (nombre) => {
    const palabras = nombre.trim().split(/\s+/);
    return (palabras[0][0] + (palabras.length > 1 ? palabras[palabras.length - 1][0] : "")).toUpperCase();
  };

  const agente = navigator.userAgent;
  const enIphone = /iPhone|iPad|iPod/.test(agente) || (/Macintosh/.test(agente) && navigator.maxTouchPoints > 1);
  const enAndroid = /Android/.test(agente);
  // Navegador que una aplicación lleva dentro: no abre calendarios.
  const enAplicacion =
    /Instagram|FBA[NV]|FB_IAB|TikTok|musical_ly|Bytedance|; ?wv\)/i.test(agente) ||
    (enIphone && !/Safari|Macintosh/.test(agente) && !navigator.standalone);

  const cuentas = (config.instagram || []).map((usuario) => String(usuario).trim().replace(/^@/, "")).filter(Boolean);
  const organizadores = config.organizadores || [];
  const ganadores = config.ganadores || [];

  const datos = {
    cierre: momento(cierre),
    sorteo: momento(sorteo),
    vencimiento: dia(vencimiento, { anio: true, semana: false }),
    "vencimiento-corto": `${partes(vencimiento, { day: "numeric" }).day} ${mesCorto(vencimiento)} ${partes(vencimiento, { year: "numeric" }).year}`,
    "fecha-corta": fechaCorta(sorteo),
    "sorteo-corto": `${partes(sorteo, { day: "numeric" }).day} ${mesCorto(sorteo)}, ${hora(sorteo)}`,
  };
  $$("[data-dato]").forEach((elemento) => {
    if (datos[elemento.dataset.dato]) elemento.textContent = datos[elemento.dataset.dato];
  });

  if (cuentas.length) {
    const paso = $("#paso-instagram");
    paso.textContent = "Sigue a ";
    cuentas.forEach((usuario, i) => {
      if (i) paso.append(i === cuentas.length - 1 ? " y " : ", ");
      const enlace = crear("a", "", `@${usuario}`);
      enlace.href = `https://www.instagram.com/${encodeURIComponent(usuario)}/`;
      enlace.target = "_blank";
      enlace.rel = "noopener";
      paso.append(enlace);
    });
    paso.append(`. Tienes que ${cuentas.length > 1 ? "seguirlas" : "seguirla"} hasta el momento del sorteo. También es obligatorio comentar la publicación del sorteo.`);
    if (cuentas.length === 1) paso.previousElementSibling.textContent = "Sigue la cuenta y comenta";
  }

  const fichas = {
    organizadores: enumerar(organizadores.map(({ nombre }) => nombre)),
    cuentas: cuentas.length ? enumerar(cuentas.map((usuario) => `@${usuario}`)) : "las cuentas que se anunciarán en esta página",
    cierre: momento(cierre, { anio: true }),
    sorteo: momento(sorteo, { anio: true }),
    vencimiento: datos.vencimiento,
    contacto: config.contacto || "los organizadores",
  };
  const listaBases = $("#lista-bases");
  const botonBases = $("#abrir-bases");
  const alternar = (base, abrir) => {
    base.classList.toggle("abierta", abrir);
    $(".base__boton", base).setAttribute("aria-expanded", String(abrir));
    $(".base__cuerpo", base).setAttribute("aria-hidden", String(!abrir));
  };
  const rotularBases = () => {
    botonBases.textContent = $(".base:not(.abierta)", listaBases) ? "Abrir todas" : "Cerrar todas";
  };
  (config.bases || []).forEach(({ titulo, texto }, i) => {
    const base = crear("li", "base");
    const cabeza = crear("h3", "base__cabeza");
    const boton = crear("button", "base__boton");
    const cuerpo = crear("div", "base__cuerpo");
    const interior = crear("div");
    boton.type = "button";
    boton.setAttribute("aria-controls", `base-${i + 1}`);
    boton.append(crear("span", "base__numero", dos(i + 1)), crear("span", "base__titulo", titulo), crear("span", "base__signo"));
    cuerpo.id = `base-${i + 1}`;
    interior.append(crear("p", "", texto.replace(/\{(\w+)\}/g, (ficha, clave) => fichas[clave] ?? ficha)));
    cuerpo.append(interior);
    cabeza.append(boton);
    base.append(cabeza, cuerpo);
    base.dataset.revelar = "";
    base.style.setProperty("--orden", Math.min(i, 4));
    listaBases.append(base);
    alternar(base, i === 0);
  });
  listaBases.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".base__boton");
    if (!boton) return;
    const base = boton.closest(".base");
    alternar(base, !base.classList.contains("abierta"));
    rotularBases();
  });
  botonBases.addEventListener("click", () => {
    const abrir = Boolean($(".base:not(.abierta)", listaBases));
    $$(".base", listaBases).forEach((base) => alternar(base, abrir));
    rotularBases();
  });
  botonBases.hidden = !listaBases.children.length;
  rotularBases();

  const listaOrganizadores = $("#lista-organizadores");
  organizadores.forEach(({ nombre, instagram }) => {
    const ficha = crear("li", "organizador");
    const enlace = crear(instagram ? "a" : "span", "organizador__enlace");
    const avatar = crear("span", "organizador__avatar", iniciales(nombre));
    avatar.setAttribute("aria-hidden", "true");
    ficha.dataset.revelar = "";
    ficha.style.setProperty("--orden", listaOrganizadores.children.length);
    enlace.append(avatar, crear("span", "", nombre));
    if (instagram) {
      enlace.href = `https://www.instagram.com/${encodeURIComponent(instagram)}/`;
      enlace.target = "_blank";
      enlace.rel = "noopener";
      enlace.setAttribute("aria-label", `${nombre}, Instagram @${instagram}`);
      enlace.append(crear("span", "organizador__cuenta", `@${instagram} ↗`));
    }
    ficha.append(enlace);
    listaOrganizadores.append(ficha);
  });
  if (config.contacto) {
    const contacto = $("#contacto");
    const enlace = $("a", contacto);
    enlace.href = `https://wa.me/${config.contacto.replace(/\D/g, "").replace(/^0/, "58")}`;
    enlace.target = "_blank";
    enlace.rel = "noopener";
    enlace.textContent = config.contacto;
    contacto.hidden = false;
  }

  const sitio = $('meta[property="og:url"]').content;
  const invitar = $("#invitar");
  const compartir = $("#compartir");
  const recordar = $("#recordar");
  const enUTC = (fecha) => fecha.toISOString().replace(/[-:]|\.\d+/g, "");
  const consulta = (datos) => Object.entries(datos).map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`).join("&");
  const google = `https://calendar.google.com/calendar/render?${consulta({
    action: "TEMPLATE",
    text: "Sorteo de Navidad: 4 cupones de Devin Max",
    dates: `${enUTC(sorteo)}/${enUTC(new Date(+sorteo + 1800000))}`,
    ctz: ZONA,
    details: `La ruleta gira en vivo y salen los cuatro ganadores: ${sitio}`,
    location: sitio,
  })}`;
  if (enAplicacion) {
    recordar.addEventListener("click", (evento) => {
      evento.preventDefault();
      const nombre = /Instagram/i.test(agente) ? "Instagram" : "Esta aplicación";
      $("#recordar-nota").textContent = `${nombre} no deja abrir el calendario desde aquí. Toca los tres puntos de arriba, elige abrir en el navegador e inténtalo de nuevo.`;
    });
  } else if (enIphone && !/CriOS|FxiOS|EdgiOS/.test(agente)) {
    recordar.href = new URL("../../../sorteo.ics", import.meta.url).href;
  } else if (enAndroid) {
    recordar.href = `intent://${google.slice(8)}#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=${encodeURIComponent(google)};end`;
  } else {
    recordar.href = google;
    recordar.target = "_blank";
    recordar.rel = "noopener";
  }

  if (ganadores.length) {
    const lista = $("#lista-ganadores");
    ganadores.forEach(({ nombre, foto }, i) => {
      const ficha = crear("li", "ganador");
      let retrato;
      if (foto) {
        retrato = crear("img", "ganador__foto");
        retrato.src = foto;
        retrato.alt = `Foto de ${nombre}`;
        retrato.loading = "lazy";
      } else {
        retrato = crear("div", "ganador__foto", iniciales(nombre));
        retrato.setAttribute("aria-hidden", "true");
      }
      ficha.dataset.revelar = "";
      ficha.style.setProperty("--orden", i);
      ficha.append(retrato, crear("p", "ganador__puesto", `Ganador ${i + 1}`), crear("p", "ganador__nombre", nombre));
      lista.append(ficha);
    });
    if (config.capturaSorteo) {
      const captura = $("#captura");
      $("img", captura).src = config.capturaSorteo;
      captura.hidden = false;
    }
    $("#ganadores").hidden = false;
  }

  const pausado = (() => {
    try {
      return localStorage.getItem("sorteo-animaciones") === "pausa";
    } catch {
      return false;
    }
  })();
  const animable = !pausado && "animate" in Element.prototype;
  const ponerDigitos = (contenedor, texto) => {
    if (contenedor.dataset.texto === texto) return;
    const primera = contenedor.dataset.texto === undefined;
    contenedor.dataset.texto = texto;
    if (primera) contenedor.textContent = "";
    [...texto].forEach((caracter, i) => {
      const celda = contenedor.children[i] || contenedor.appendChild(crear("span", "digito"));
      if (celda.dataset.valor === caracter) return;
      celda.dataset.valor = caracter;
      const anterior = celda.lastElementChild;
      const cara = celda.appendChild(crear("span", "digito__cara", caracter));
      if (!anterior) return;
      if (primera || !animable || document.hidden) {
        anterior.remove();
        return;
      }
      const opciones = { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
      anterior.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(70%)", opacity: 0 }], opciones).onfinish = () =>
        anterior.remove();
      cara.animate([{ transform: "translateY(-70%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], opciones);
    });
  };

  const boton = $("#boton-principal");
  const botonBarra = $("#barra-boton");
  const notaAccion = $("#accion-nota");
  const cuenta = $("#cuenta");
  const tituloCuenta = $("#cuenta-titulo");
  const etiquetaBarra = $("#barra-etiqueta");
  const cuentaBarra = $("#barra-cuenta");
  const falta = $("#vivo-falta");
  const unidades = Object.fromEntries($$("[data-unidad]").map((elemento) => [elemento.dataset.unidad, elemento]));
  const lector = cuenta.appendChild(crear("p", "oculto"));
  $(".cuenta__cajas", cuenta).setAttribute("aria-hidden", "true");

  const gratis = "Gratis · Solo estudiantes de la UNET · Una inscripción por persona";
  const ESTADOS = {
    pronto: { boton: "Inscripciones muy pronto", corto: "Muy pronto", nota: gratis },
    programado: { boton: "Inscripciones muy pronto", corto: "Muy pronto", nota: `Abren el ${momento(apertura)} para cuentas @unet.edu.ve.`, titulo: "Las inscripciones abren en", etiqueta: "Abre en", meta: apertura },
    abierto: { boton: "Participar ahora", corto: "Participar", enlace: config.formulario, nueva: true, nota: "Entra con tu cuenta @unet.edu.ve: las respuestas desde Gmail u otro correo no cuentan. Una inscripción por persona." },
    cerrado: { boton: "Ver el sorteo en vivo", corto: "Ver sorteo", enlace: "#en-vivo", nota: `Las inscripciones cerraron el ${datos.cierre}.`, titulo: "El sorteo empieza en", etiqueta: "Sorteo en", meta: sorteo, mensaje: `El ${datos.sorteo} se sortean 4 cupones de Devin Max entre estudiantes de la UNET. Mira la ruleta en vivo:` },
    finalizado: { boton: "Ver a los ganadores", corto: "Ganadores", enlace: "#ganadores", nota: "El sorteo terminó. Gracias por participar.", etiqueta: "Sorteo" },
  };
  const MENSAJE = `Sorteo de Navidad para estudiantes de la UNET: 4 cupones de Devin Max, de 200 dólares cada uno. Participar es gratis y las inscripciones cierran el ${datos.cierre}:`;
  const estadoEn = (instante) =>
    ganadores.length ? "finalizado" : instante >= cierre ? "cerrado" : !config.formulario ? "pronto" : instante < apertura ? "programado" : "abierto";
  const vestir = (elemento, texto, enlace, nueva) => {
    $(".boton__texto", elemento).textContent = texto;
    if (enlace) {
      elemento.href = enlace;
      elemento.removeAttribute("aria-disabled");
    } else {
      elemento.removeAttribute("href");
      elemento.setAttribute("aria-disabled", "true");
    }
    if (nueva) {
      elemento.target = "_blank";
      elemento.rel = "noopener";
    } else {
      elemento.removeAttribute("target");
      elemento.removeAttribute("rel");
    }
  };

  let estado = "";
  let minutoLeido = -1;
  const aplicar = (nuevo) => {
    estado = nuevo;
    const { boton: texto, corto, enlace, nueva, nota, titulo = "Las inscripciones cierran en", etiqueta = "Cierra en", mensaje = MENSAJE } = ESTADOS[nuevo];
    document.body.dataset.estado = nuevo;
    vestir(boton, texto, enlace, nueva);
    vestir(botonBarra, corto, enlace, nueva);
    notaAccion.textContent = nota;
    tituloCuenta.textContent = titulo;
    etiquetaBarra.textContent = etiqueta;
    compartir.href = `https://wa.me/?text=${encodeURIComponent(`${mensaje}\n${sitio}`)}`;
  };
  const tic = () => {
    const instante = ahora();
    const nuevo = estadoEn(instante);
    if (nuevo !== estado) aplicar(nuevo);

    const paraSorteo = sorteo - instante;
    invitar.hidden = estado === "finalizado" || paraSorteo <= 0;
    falta.hidden = estado === "finalizado" || document.body.dataset.sorteo === "iniciado";
    if (!falta.hidden) {
      const minutos = Math.floor(paraSorteo / 60000);
      falta.textContent =
        paraSorteo > 0
          ? `Faltan ${Math.floor(minutos / 1440)} d ${Math.floor((minutos % 1440) / 60)} h ${minutos % 60} min para el sorteo.`
          : "El sorteo está por comenzar.";
    }

    const restante = (ESTADOS[estado].meta || cierre) - instante;
    cuenta.hidden = estado === "finalizado" || restante <= 0;
    if (cuenta.hidden) {
      etiquetaBarra.textContent = "Sorteo";
      cuentaBarra.textContent = estado === "finalizado" ? "Finalizado" : "En marcha";
      return;
    }
    const segundos = Math.floor(restante / 1000);
    const d = Math.floor(segundos / 86400);
    const h = Math.floor((segundos % 86400) / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    const s = segundos % 60;
    ponerDigitos(unidades.dias, dos(d));
    ponerDigitos(unidades.horas, dos(h));
    ponerDigitos(unidades.minutos, dos(m));
    ponerDigitos(unidades.segundos, dos(s));
    cuentaBarra.textContent = `${d} d ${dos(h)} h ${dos(m)} min ${dos(s)} s`;
    if (m !== minutoLeido) {
      minutoLeido = m;
      lector.textContent = `Faltan ${d} días, ${h} horas y ${m} minutos.`;
    }
  };
  tic();
  setInterval(tic, 1000);
})();
