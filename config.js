export const SUPABASE_URL = "https://ebczrhznygnmhrmyqcbq.supabase.co";
export const SUPABASE_KEY = "sb_publishable_00QT0VWv4fAzSy_sgOc__w_boTqvrHE";

export const SORTEO = {
  apertura: "2026-12-21T22:00:00-04:00",
  cierre: "2026-12-24T12:00:00-04:00",
  sorteo: "2026-12-24T15:00:00-04:00",
  vencimientoCupon: "2026-12-31T12:00:00-04:00",
  formulario: "https://docs.google.com/forms/d/e/1FAIpQLScFCq_C42qfsSaZa_K-HD9HlwE8iO81iFGXWIlyPuEpzXt3Sw/viewform?pli=1",
  instagram: ["ceie_unet"],
  contacto: "0424-7159005",
  organizadores: [
    { nombre: "Roberth Olivares", instagram: "rob_rth" },
    { nombre: "Ernesto Pernía", instagram: "ernestoper04" },
    { nombre: "José David Vivas", instagram: "j_vbautista" },
    { nombre: "José David Fortoul", instagram: "jose_david_fortoul" },
    { nombre: "Dara Omaña", instagram: "dnat_ing" }
  ],
  ganadores: [],
  capturaSorteo: "",
  contadorDesde: 20,
  bases: [
    {
      titulo: "Quién organiza",
      texto: "{organizadores}, miembros del Centro de Estudiantes de Ingeniería Electrónica de la UNET."
    },
    {
      titulo: "Quién puede participar",
      texto: "Estudiantes de la UNET de cualquier carrera, con correo @unet.edu.ve. Los organizadores no participan."
    },
    {
      titulo: "Cómo participar",
      texto: "Sigue en Instagram a {cuentas}, comenta la publicación del sorteo y llena el formulario con tu cuenta @unet.edu.ve. Se admite una inscripción por persona y participar es gratis."
    },
    {
      titulo: "Plazo",
      texto: "Las inscripciones cierran el {cierre}, hora de Venezuela."
    },
    {
      titulo: "Sorteo",
      texto: "Se hace el {sorteo} con una ruleta que se ve en vivo en esta página. Salen cuatro ganadores distintos, elegidos al azar entre las inscripciones válidas."
    },
    {
      titulo: "Premio",
      texto: "Cada ganador recibe un cupón de 200 USD en créditos para una cuenta Max de Devin. Se canjea en la cuenta de Devin del ganador hasta el {vencimiento} y no se cambia por dinero."
    },
    {
      titulo: "Verificación y entrega",
      texto: "Cada ganador debe seguir a las cuentas indicadas en el momento del sorteo, haber comentado la publicación del sorteo, responder en 48 horas al aviso enviado a su correo institucional y mostrar su carnet estudiantil a los organizadores. Si no cumple alguna de estas condiciones, pierde el premio y ese cupón se sortea de nuevo."
    },
    {
      titulo: "Datos personales",
      texto: "Se piden nombre completo, correo institucional, carrera y usuario de Instagram, y se usan solo para este sorteo. El nombre de cada participante aparece en la ruleta en vivo, y de los ganadores se publican el nombre y una foto. Los datos se eliminan cuando termina la entrega de los premios."
    },
    {
      titulo: "Contacto",
      texto: "Para dudas o reclamos escribe por WhatsApp al {contacto}."
    }
  ]
};
