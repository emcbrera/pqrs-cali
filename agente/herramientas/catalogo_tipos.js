// Herramienta 1 del agente: catalogo_tipos
// Nodo en n8n: "Code Tool" conectado al AI Agent (entrada "Tool").
//   Name:        catalogo_tipos
//   Description: Devuelve la definición, el plazo legal en días hábiles y ejemplos de cada tipo
//                de PQRS. Úsala cuando dudes entre dos tipos (por ejemplo, queja o reclamo).
//   Language:    JavaScript
// Pegar este código en el campo "JavaScript". La herramienta ignora la consulta y devuelve el catálogo completo.
// Plazos según el enunciado del caso (Ley 1755 de 2015, art. 14).

const catalogo = [
  {
    tipo: "petición",
    plazo_dias_habiles: 15,
    definicion: "Solicitud respetuosa para que la alcaldía haga algo o expida un documento (paz y salvo, certificado, permiso, licencia).",
    ejemplos: ["Necesito el paz y salvo del predial", "Solicito poda del árbol de mi cuadra"]
  },
  {
    tipo: "queja",
    plazo_dias_habiles: 15,
    definicion: "Inconformidad por la forma en que se presta un servicio o por la conducta de un servidor público, o por el mal estado de un bien público.",
    ejemplos: ["Hay un hueco enorme en la calle 5", "El funcionario de la ventanilla me atendió de mala manera"]
  },
  {
    tipo: "reclamo",
    plazo_dias_habiles: 15,
    definicion: "Exigencia de corregir un error o una injusticia concreta que afectó al ciudadano (cobro mal liquidado, servicio no prestado).",
    ejemplos: ["Me cobraron dos veces el impuesto de vehículo", "Pagué la multa y sigue apareciendo"]
  },
  {
    tipo: "sugerencia",
    plazo_dias_habiles: 15,
    definicion: "Propuesta para mejorar un servicio o un proceso de la alcaldía.",
    ejemplos: ["Deberían habilitar pagos en línea", "Propongo una ciclovía los domingos"]
  },
  {
    tipo: "denuncia",
    plazo_dias_habiles: 15,
    definicion: "Puesta en conocimiento de una conducta posiblemente irregular o ilegal (corrupción, ruido, construcción ilegal, invasión del espacio público). Puede ser anónima.",
    ejemplos: ["Un funcionario me pidió plata para agilizar el trámite", "Ruido nocturno en un establecimiento"]
  },
  {
    tipo: "solicitud de información",
    plazo_dias_habiles: 10,
    definicion: "Pide datos, documentos o copias que tiene la alcaldía.",
    ejemplos: ["¿Cuántos cupos hay en colegios públicos para 2027?", "Copia del contrato de pavimentación"]
  },
  {
    tipo: "consulta",
    plazo_dias_habiles: 30,
    definicion: "Pide el concepto o la interpretación de la alcaldía sobre una norma o un procedimiento.",
    ejemplos: ["¿Qué requisitos tiene el permiso de cargue y descargue?", "¿Necesito licencia para remodelar mi fachada?"]
  }
];

return JSON.stringify(catalogo);
