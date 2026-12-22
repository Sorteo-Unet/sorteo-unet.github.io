// Se pega en el formulario: menu de tres puntos > Editor de Apps Script.
// Antes de ejecutar configurar(), agrega en Configuracion del proyecto >
// Propiedades de script: TOKEN_FORMULARIO, WHATSAPP y CORREOS_PRUEBA (separados por comas).

const SUPABASE_URL = 'https://ebczrhznygnmhrmyqcbq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_00QT0VWv4fAzSy_sgOc__w_boTqvrHE';
const CIERRE = '2026-12-24T12:00:00-04:00';
const SORTEO = '2026-12-24T15:00:00-04:00';
const DIAS_DE_AVISOS = 7;
const PAGINA = 'https://roberth1012.github.io/sorteo-devin-unet/';

const PREGUNTAS = {
  p_nombre: 'nombre completo',
  p_carrera: 'carrera',
  p_instagram: 'usuario de instagram',
};

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

// Ejecutar una sola vez, a mano.
function configurar() {
  const form = FormApp.getActiveForm();
  const titulos = form.getItems().map((item) => normalizar(item.getTitle()));
  const errores = Object.values(PREGUNTAS)
    .filter((titulo) => !titulos.includes(titulo))
    .map((titulo) => 'Falta la pregunta: ' + titulo);

  if (!form.collectsEmail()) errores.push('Activa Recopilar direcciones de correo: Verificado.');
  const props = PropertiesService.getScriptProperties();
  ['TOKEN_FORMULARIO', 'WHATSAPP'].filter((p) => !props.getProperty(p)).forEach((p) => errores.push('Falta la propiedad ' + p + '.'));
  if (errores.length) throw new Error(errores.join('\n'));

  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('avisarGanadores').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('cerrar').timeBased().at(new Date(CIERRE)).create();
  sincronizar();
  console.log('Listo: el formulario quedó conectado.');
}

// Envia las respuestas nuevas. Si algo falla, se reintenta cada 5 minutos.
function sincronizar() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const form = FormApp.getActiveForm();
    const ultimo = Number(props.getProperty('ULTIMO_ENVIO') || 0);
    // Repasa el ultimo minuto; la base de datos ignora las repetidas.
    const respuestas = ultimo ? form.getResponses(new Date(ultimo - 60000)) : form.getResponses();

    respuestas.forEach((respuesta) => {
      enviar(respuesta, props.getProperty('TOKEN_FORMULARIO'));
      props.setProperty('ULTIMO_ENVIO', String(respuesta.getTimestamp().getTime()));
    });
  } finally {
    lock.releaseLock();
  }
}

function enviar(respuesta, token) {
  const valores = {};
  respuesta.getItemResponses().forEach((r) => {
    valores[normalizar(r.getItem().getTitle())] = String(r.getResponse());
  });

  const datos = {
    p_token: token,
    p_respuesta_id: respuesta.getId(),
    p_enviado_en: respuesta.getTimestamp().toISOString(),
    // El correo verificado por Google, no el que la persona escribe.
    p_correo: respuesta.getRespondentEmail(),
  };
  Object.entries(PREGUNTAS).forEach(([campo, titulo]) => {
    datos[campo] = valores[titulo] || null;
  });

  const resultado = llamar('registrar_formulario', datos);
  if (!resultado.ok) console.warn('Respuesta rechazada: ' + resultado.motivo);
}

function llamar(funcion, datos) {
  const r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/' + funcion, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: SUPABASE_KEY },
    payload: JSON.stringify(datos),
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) {
    throw new Error('Supabase respondió ' + r.getResponseCode() + ': ' + r.getContentText());
  }
  return JSON.parse(r.getContentText());
}

// Corre cada minuto, pero solo actua desde la hora del sorteo.
function avisarGanadores() {
  const pasado = Date.now() - new Date(SORTEO).getTime();
  if (pasado < 0 || pasado > DIAS_DE_AVISOS * 86400000) return;

  const p_token = PropertiesService.getScriptProperties().getProperty('TOKEN_FORMULARIO');
  const fallos = [];
  llamar('ganadores_por_avisar', { p_token }).forEach(({ giro, nombre, correo }) => {
    // Se marca antes de enviar para no repetir el correo.
    if (!llamar('marcar_aviso', { p_token, p_giro: giro, p_avisado: true })) return;
    try {
      enviarAviso(correo, nombre);
    } catch (error) {
      llamar('marcar_aviso', { p_token, p_giro: giro, p_avisado: false });
      fallos.push(error.message);
    }
  });
  if (fallos.length) throw new Error('No se pudo avisar: ' + fallos.join(' | '));
}

function enviarAviso(correo, nombre, prueba) {
  const whatsapp = PropertiesService.getScriptProperties().getProperty('WHATSAPP');
  const texto = [
    'Hola, ' + nombre.trim().split(/\s+/)[0] + ':',
    '¡Felicidades! Eres uno de los 3 ganadores del sorteo de cupones de Devin Max, organizado por miembros del Centro de Estudiantes de Ingeniería Electrónica de la UNET.',
    'Para recibir tu cupón, escríbenos por WhatsApp al ' + whatsapp + ' en las próximas 48 horas y ten a mano tu carnet estudiantil. Antes de entregarlo, comprobaremos que sigues a @ceie_unet.',
    'Puedes ver el resultado aquí: ' + PAGINA,
    'Nunca te pediremos contraseñas ni dinero.',
  ];
  if (prueba) texto.unshift('ESTO ES UNA PRUEBA para los administradores. El sorteo real es el jueves 24 de diciembre.');
  MailApp.sendEmail(correo, (prueba ? '[PRUEBA] ' : '') + '¡Ganaste un cupón de Devin Max en el sorteo del CEIE!', texto.join('\n\n'));
}

// Ejecutar a mano para comprobar el correo sin tocar el sorteo.
function probarAviso() {
  const correos = PropertiesService.getScriptProperties().getProperty('CORREOS_PRUEBA').split(',').map((c) => c.trim());
  correos.forEach((correo) => enviarAviso(correo, 'administrador', true));
  console.log('Prueba enviada a ' + correos.length + ' correos.');
}

function cerrar() {
  FormApp.getActiveForm().setAcceptingResponses(false);
  sincronizar();
}
