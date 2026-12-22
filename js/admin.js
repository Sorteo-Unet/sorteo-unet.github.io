import { SUPABASE_URL, SUPABASE_KEY } from "../config.js";

const $ = (selector) => document.querySelector(selector);
const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto != null) elemento.textContent = texto;
  return elemento;
};
const fecha = (valor) =>
  new Intl.DateTimeFormat("es-VE", { timeZone: "America/Caracas", dateStyle: "medium", timeStyle: "short" }).format(new Date(valor));

const CLAVE_SESION = "sorteo-admin";
const PAGINA = 1000;
const NOMBRES_ESTADO = { pendiente: "Pendiente", valido: "Válido", descalificado: "Descalificado" };

const leerSesion = () => JSON.parse(localStorage.getItem(CLAVE_SESION) || "null");

let sesion = leerSesion();
let datos = null;
let desfase = 0;
let ocupado = false;

const avisar = (texto = "") => {
  $("#aviso").textContent = texto;
  $("#aviso").hidden = !texto;
};

const mostrarAcceso = (texto) => {
  sesion = null;
  datos = null;
  localStorage.removeItem(CLAVE_SESION);
  $("#panel").hidden = $("#salir").hidden = true;
  $("#acceso").hidden = false;
  avisar(texto);
};

const pedir = async (ruta, { cuerpo, token } = {}) => {
  const respuesta = await fetch(SUPABASE_URL + ruta, {
    method: cuerpo ? "POST" : "GET",
    headers: {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  const contenido = await respuesta.json().catch(() => null);
  if (respuesta.ok) return contenido;
  const error = new Error(contenido?.message || contenido?.msg || `Error ${respuesta.status}`);
  error.codigo = respuesta.status;
  throw error;
};

const autenticar = async (tipo, cuerpo) => {
  const r = await pedir(`/auth/v1/token?grant_type=${tipo}`, { cuerpo });
  sesion = { token: r.access_token, renovar: r.refresh_token, vence: Date.now() + r.expires_in * 1000 };
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
};

let renovacion = null;
const api = async (ruta, cuerpo) => {
  // Otra pestaña pudo renovar o cerrar la sesión.
  sesion = leerSesion();
  if (!sesion) throw Object.assign(new Error("Sesión cerrada"), { codigo: 401 });
  if (Date.now() > sesion.vence - 60000) {
    renovacion ??= autenticar("refresh_token", { refresh_token: sesion.renovar }).finally(() => (renovacion = null));
    try {
      await renovacion;
    } catch (error) {
      if ([400, 403].includes(error.codigo)) error.codigo = 401;
      throw error;
    }
  }
  return pedir(`/rest/v1/${ruta}`, { cuerpo, token: sesion.token });
};
const rpc = (nombre, cuerpo = {}) => api(`rpc/${nombre}`, cuerpo);
const leerTodo = async (ruta) => {
  const filas = [];
  for (let parte; !parte || parte.length === PAGINA; ) {
    parte = await api(`${ruta}&limit=${PAGINA}&offset=${filas.length}`);
    filas.push(...parte);
  }
  return filas;
};

const preguntar = ({ titulo, texto, si, motivo }) =>
  new Promise((resolver) => {
    const dialogo = $("#dialogo");
    $("#dialogo-titulo").textContent = titulo;
    $("#dialogo-texto").textContent = texto;
    $("#dialogo-si").textContent = si;
    $("#dialogo-campo").hidden = !motivo;
    $("#motivo").required = Boolean(motivo);
    $("#motivo").value = "";
    dialogo.returnValue = "no";
    dialogo.addEventListener(
      "close",
      () => resolver(dialogo.returnValue === "si" ? { motivo: $("#motivo").value.trim() } : null),
      { once: true }
    );
    dialogo.showModal();
  });

const boton = (texto, alPulsar) => {
  const elemento = crear("button", "accion", texto);
  elemento.type = "button";
  elemento.disabled = ocupado;
  elemento.addEventListener("click", alPulsar);
  return elemento;
};

const personaFicha = (titulo, lineas, estado) => {
  const elemento = crear("li", "persona");
  const cuerpo = elemento.appendChild(crear("div", "persona__datos"));
  cuerpo.append(crear("strong", "", titulo), ...lineas.filter(Boolean).map((linea) => crear("p", "", linea)));
  if (estado) {
    elemento.dataset.estado = estado;
    elemento.append(crear("span", "persona__estado", NOMBRES_ESTADO[estado]));
  }
  return elemento;
};

const ejecutar = async (accion) => {
  if (ocupado) return;
  ocupado = true;
  pintar();
  let fallo = "";
  try {
    await accion();
  } catch (error) {
    if (error.codigo === 401) {
      ocupado = false;
      return mostrarAcceso("Tu sesión terminó. Entra de nuevo.");
    }
    fallo = error.message;
  }
  ocupado = false;
  await cargar();
  if (fallo && sesion) avisar(fallo);
};

const descalificar = async (inscrito) => {
  const r = await preguntar({
    titulo: `Descalificar a ${inscrito.nombre}`,
    texto: "No podrá ganar. Si ya había ganado, su puesto queda libre para otro giro y no se puede deshacer.",
    si: "Descalificar",
    motivo: true,
  });
  if (r) ejecutar(() => rpc("moderar", { p_inscrito: inscrito.id, p_estado: "descalificado", p_motivo: r.motivo }));
};
const cambiarEstado = (inscrito, estado) => ejecutar(() => rpc("moderar", { p_inscrito: inscrito.id, p_estado: estado }));

const pintarLista = () => {
  const texto = $("#buscar").value.trim().toLowerCase().replace(/^@/, "");
  const estado = $("#filtro").value;
  const anulados = new Set(datos.giros.filter((giro) => giro.anulado_en).map((giro) => giro.inscrito_id));
  const visibles = datos.inscritos.filter(
    (i) => (!estado || i.estado === estado) && `${i.nombre} ${i.correo} ${i.instagram}`.toLowerCase().includes(texto)
  );
  $("#inscritos").replaceChildren(
    ...visibles.map((i) => {
      const elemento = personaFicha(i.nombre, [i.correo, i.carrera, i.motivo && `Motivo: ${i.motivo}`], i.estado);
      const perfil = crear("a", "", `@${i.instagram}`);
      perfil.href = `https://www.instagram.com/${encodeURIComponent(i.instagram)}/`;
      perfil.target = "_blank";
      perfil.rel = "noopener";
      elemento.firstElementChild.append(perfil);
      if (i.estado === "pendiente") elemento.append(boton("Validar", () => cambiarEstado(i, "valido")));
      if (i.estado !== "descalificado") elemento.append(boton("Descalificar", () => descalificar(i)));
      else if (!anulados.has(i.id)) elemento.append(boton("Readmitir", () => cambiarEstado(i, "pendiente")));
      return elemento;
    })
  );
  if (!visibles.length) $("#inscritos").append(crear("li", "persona", "No hay inscritos para mostrar."));
};

const pintarInicio = () => {
  const { estado, inscritos, giros } = datos;
  const vigentes = giros.filter((giro) => !giro.anulado_en).length;
  const disponibles = inscritos.filter((i) => i.estado !== "descalificado" && !giros.some((g) => g.inscrito_id === i.id)).length;
  const falta = new Date(estado.sortea_en) - (Date.now() + desfase);
  const libres = estado.num_ganadores - vigentes;
  const minutos = Math.ceil(falta / 60000);
  const iniciar = $("#iniciar");

  iniciar.hidden = estado.iniciado && !libres;
  iniciar.textContent = estado.iniciado ? "Sortear puesto libre" : "Iniciar sorteo";
  iniciar.disabled = ocupado || falta > 0 || disponibles < (estado.iniciado ? 1 : estado.num_ganadores);
  $("#estado-texto").textContent = estado.iniciado
    ? libres
      ? `Quedan ${libres} puestos por sortear.`
      : "El sorteo terminó. Si descalificas a un ganador, podrás sortear su puesto de nuevo."
    : falta > 0
      ? `Se habilita: ${fecha(estado.sortea_en)} Faltan ${Math.floor(minutos / 1440)} d ${Math.floor((minutos % 1440) / 60)} h ${minutos % 60} min.`
      : disponibles < estado.num_ganadores
        ? `Hacen falta al menos ${estado.num_ganadores} participantes.`
        : `Listo para comenzar con ${disponibles} participantes.`;
};

const pintar = () => {
  if (!datos) return;
  const { inscritos, giros, rechazos } = datos;
  const contar = (estado) => inscritos.filter((i) => i.estado === estado).length;
  $("#cifras").replaceChildren(
    ...[
      ["Inscritos", inscritos.length],
      ["Pendientes", contar("pendiente")],
      ["Válidos", contar("valido")],
      ["Descalificados", contar("descalificado")],
    ].map(([nombre, valor]) => {
      const caja = crear("div");
      caja.append(crear("dt", "", nombre), crear("dd", "", valor));
      return caja;
    })
  );

  const vigentes = giros.filter((giro) => !giro.anulado_en).sort((a, b) => a.puesto - b.puesto);
  $("#zona-ganadores").hidden = !vigentes.length;
  $("#ganadores").replaceChildren(
    ...vigentes.map((giro) => {
      const i = inscritos.find(({ id }) => id === giro.inscrito_id);
      if (!i) return "";
      const elemento = personaFicha(`${giro.puesto}. ${i.nombre}`, [i.correo, `@${i.instagram}`, `Entre ${giro.participantes} participantes`, giro.avisado_en ? `Avisado por correo: ${fecha(giro.avisado_en)}` : "Aviso por correo pendiente"]);
      elemento.append(boton("Descalificar", () => descalificar(i)));
      return elemento;
    })
  );

  $("#zona-rechazos").hidden = !rechazos.length;
  $("#rechazos").replaceChildren(
    ...rechazos.map((r) => personaFicha(r.nombre || "Sin nombre", [r.correo, r.instagram, `${r.motivo} (${fecha(r.enviado_en || r.creado_en)})`]))
  );
  pintarInicio();
  pintarLista();
};

const cargar = async () => {
  try {
    const [estado, inscritos, giros, rechazos] = await Promise.all([
      rpc("estado_sorteo"),
      leerTodo("inscritos?select=id,nombre,correo,carrera,instagram,estado,motivo&order=enviado_en.desc,id"),
      leerTodo("giros?select=id,puesto,inscrito_id,participantes,anulado_en,avisado_en&order=id"),
      leerTodo("rechazos?select=respuesta_id,nombre,correo,instagram,motivo,enviado_en,creado_en&resuelto_en=is.null&order=creado_en.desc,respuesta_id"),
    ]);
    if (!sesion) return;
    const nuevos = { estado, inscritos, giros, rechazos };
    const { ahora: _, ...fijo } = estado;
    const huella = JSON.stringify([fijo, inscritos, giros, rechazos]);
    desfase = new Date(estado.ahora) - Date.now();
    const cambio = huella !== datos?.huella;
    datos = { ...nuevos, huella };
    avisar();
    if (cambio || document.querySelector("#inscritos button:disabled")) pintar();
    else pintarInicio();
  } catch (error) {
    if (error.codigo === 401) mostrarAcceso("Tu sesión terminó. Entra de nuevo.");
    else avisar(`No se pudo actualizar: ${error.message}`);
  }
};

const abrir = async () => {
  try {
    if (!(await rpc("es_admin"))) return mostrarAcceso("Esta cuenta no es de un administrador.");
  } catch (error) {
    if (error.codigo === 401) return mostrarAcceso("Tu sesión terminó. Entra de nuevo.");
    return avisar("No se pudo conectar. Revisa tu internet y recarga la página.");
  }
  $("#acceso").hidden = true;
  $("#panel").hidden = $("#salir").hidden = false;
  await cargar();
};

$("#acceso").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const enviar = evento.submitter;
  if (enviar) enviar.disabled = true;
  avisar();
  try {
    await autenticar("password", { email: $("#correo").value.trim(), password: $("#clave").value });
    $("#clave").value = "";
    await abrir();
  } catch (error) {
    avisar(error.codigo === 400 ? "Correo o contraseña incorrectos." : `No se pudo entrar: ${error.message}`);
  }
  if (enviar) enviar.disabled = false;
});

$("#salir").addEventListener("click", () => {
  pedir("/auth/v1/logout?scope=local", { cuerpo: {}, token: sesion.token }).catch(() => {});
  mostrarAcceso();
});

$("#iniciar").addEventListener("click", async () => {
  const { iniciado, num_ganadores: total } = datos.estado;
  const r = await preguntar(
    iniciado
      ? { titulo: "Sortear puesto libre", texto: "Se elige al azar un nuevo ganador para el puesto libre.", si: "Sortear" }
      : { titulo: "Iniciar el sorteo", texto: `Se eligen ${total} ganadores al azar. No se puede deshacer ni repetir.`, si: "Iniciar ahora" }
  );
  if (r) ejecutar(() => rpc(iniciado ? "girar" : "iniciar_sorteo"));
});

$("#buscar").addEventListener("input", () => datos && pintarLista());
$("#filtro").addEventListener("change", () => datos && pintarLista());
setInterval(() => datos && pintarInicio(), 1000);
setInterval(() => datos && !ocupado && !document.hidden && cargar(), 10000);

if (sesion) abrir();
else mostrarAcceso();
