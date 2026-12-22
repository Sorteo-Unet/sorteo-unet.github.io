// Se pega en el formulario: menu de tres puntos > Editor de Apps Script.
// Antes de ejecutar configurar(), agrega la propiedad TOKEN_FORMULARIO en
// Configuracion del proyecto > Propiedades de la secuencia de comandos.

const SUPABASE_URL = 'https://ebczrhznygnmhrmyqcbq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_00QT0VWv4fAzSy_sgOc__w_boTqvrHE';
const CIERRE = '2026-12-24T12:00:00-04:00';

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
  if (!PropertiesService.getScriptProperties().getProperty('TOKEN_FORMULARIO')) errores.push('Falta la propiedad TOKEN_FORMULARIO.');
  if (errores.length) throw new Error(errores.join('\n'));

  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(5).create();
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

  const r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/registrar_formulario', {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: SUPABASE_KEY },
    payload: JSON.stringify(datos),
    muteHttpExceptions: true,
  });

  if (r.getResponseCode() !== 200) {
    throw new Error('Supabase respondió ' + r.getResponseCode() + ': ' + r.getContentText());
  }
  const resultado = JSON.parse(r.getContentText());
  if (!resultado.ok) console.warn('Respuesta rechazada: ' + resultado.motivo);
}

function cerrar() {
  FormApp.getActiveForm().setAcceptingResponses(false);
  sincronizar();
}
