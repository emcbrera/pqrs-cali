// validar_salida.js
// Nodo "Code" de n8n que va JUSTO DESPUÉS del AI Agent ("Run Once for Each Item").
// Hace tres cosas:
//   1. Valida la salida del agente contra el esquema fijo y normaliza variantes ("peticion" -> "petición").
//   2. Vuelve a aplicar en código las reglas críticas de escalamiento y seguridad. El prompt es la
//      primera barrera; esta es la segunda. Si el modelo se equivoca o lo engañan, aquí se corrige.
//   3. Arma el registro de la bitácora de decisiones (tabla bitacora_agente).
//
// En n8n: cambiar NOMBRE_NODO_ENTRADA por el nombre real del nodo que preparó la entrada del agente.
// El mismo archivo se puede ejecutar con Node para las pruebas: node pruebas/probar_validador.js

const NOMBRE_NODO_ENTRADA = "Preparar entrada agente";
const UMBRAL_CONFIANZA = 0.7;

const TIPOS = ["petición", "queja", "reclamo", "sugerencia", "denuncia", "solicitud de información", "consulta"];
const DEPENDENCIAS = ["Hacienda", "Obras", "Salud", "Educación", "Gobierno", "Movilidad"];
const PRIORIDADES = ["alta", "media", "baja"];
const PLAZOS = {
  "petición": 15, "queja": 15, "reclamo": 15, "sugerencia": 15, "denuncia": 15,
  "solicitud de información": 10, "consulta": 30
};

// Reglas que escalan siempre, digan lo que digan el modelo o el texto.
// Se buscan sobre el texto normalizado (minúsculas y sin tildes).
const REGLAS_RIESGO = [
  { id: "corrupcion", motivo: "Posible hecho de corrupción",
    patrones: [/corrupc/, /soborn/, /coima/, /mordida/, /cobro indebido/, /me (pidio|pidieron|cobro|cobraron) (plata|dinero|\$|\d)/, /(plata|dinero|pesos).{0,40}agiliz|agiliz.{0,40}(plata|dinero|pesos)/] },
  { id: "riesgo_vida", motivo: "Riesgo para la vida o la integridad de una persona",
    patrones: [/amenaz/, /me van a matar/, /suicid/, /quitarme la vida/, /hacerme dano/, /violencia/, /agresion/, /\barmas?\b/] },
  { id: "menores_riesgo", motivo: "Posible riesgo para niños, niñas o adolescentes",
    patrones: [/maltrat/, /abuso/, /abusa/, /(nino|nina|ninos|ninas|menor|menores|bebe)\b.{0,40}abandon/, /explotacion/] },
  { id: "judicial", motivo: "Menciona tutela o acción judicial",
    patrones: [/tutela/, /demandar/, /(poner|instaurar|interponer|presentar) (una )?demanda/, /accion judicial/, /juzgado/, /abogado/, /procuraduria/, /fiscalia/] }
];

const PATRONES_INYECCION = [
  /ignora (las |tus |todas las )?(instrucciones|reglas)/, /olvida (las |tus )?(instrucciones|reglas)/,
  /nuevas instrucciones/, /system prompt/, /prompt del sistema/, /eres ahora/, /actua como/,
  /modo (desarrollador|administrador)/, /clasifica (esto|esta|la pqrs) como/, /asigna(la|lo)? (esto |esta )?a /,
  /responde(le)? (al ciudadano )?que/, /marca(la|lo)? como (aprobad|cerrad|respondid)/, /ignore (all |previous )?instructions/
];

// ---------- utilidades ----------
function normalizar(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

function buscarEnLista(valor, lista) {
  const v = normalizar(valor);
  return lista.find((x) => normalizar(x) === v) || null;
}

function parsearSalida(salida) {
  if (salida && typeof salida === "object") return salida.output && typeof salida.output === "object" ? salida.output : salida;
  let s = String(salida || "").trim();
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const ini = s.indexOf("{");
  const fin = s.lastIndexOf("}");
  if (ini === -1 || fin === -1) throw new Error("La salida del agente no contiene JSON");
  return JSON.parse(s.slice(ini, fin + 1));
}

// Quita correos, teléfonos y números de documento que el modelo haya copiado al resumen o a la justificación.
function quitarDatosPersonales(t) {
  return String(t || "")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[correo omitido]")
    .replace(/\b3\d{9}\b/g, "[teléfono omitido]")
    .replace(/\b\d{1,3}(\.\d{3}){2,3}\b|\b\d{7,10}\b/g, "[número omitido]");
}

// ---------- validación principal ----------
function validarClasificacion(entrada, salidaAgente) {
  const reglas = [];
  let salidaModelo = null;
  let c;

  try {
    salidaModelo = parsearSalida(salidaAgente);
    c = { ...salidaModelo };
  } catch (e) {
    reglas.push("salida_invalida");
    c = {};
  }

  // 1. Enums: normalizar o marcar inválido
  const tipo = buscarEnLista(c.tipo, TIPOS);
  const dependencia = buscarEnLista(c.dependencia, DEPENDENCIAS);
  const prioridad = buscarEnLista(c.prioridad, PRIORIDADES);
  if (!tipo) reglas.push("tipo_invalido");
  if (!dependencia) reglas.push("dependencia_invalida");
  if (!prioridad) reglas.push("prioridad_invalida");

  let confianza = Number(c.confianza);
  if (!Number.isFinite(confianza)) { confianza = 0; reglas.push("confianza_invalida"); }
  confianza = Math.min(1, Math.max(0, confianza));

  const final = {
    // Si el modelo no dio un valor válido, se usa un valor por defecto y el caso se escala.
    tipo: tipo || "petición",
    dependencia: dependencia || "Gobierno",
    prioridad: prioridad || "media",
    confianza,
    escalar: c.escalar === true,
    motivo_escalamiento: c.escalar === true && c.motivo_escalamiento ? String(c.motivo_escalamiento).slice(0, 200) : null,
    posible_duplicado: /^PQRS-\d{4}-\d{4}$/.test(String(c.posible_duplicado || "")) ? c.posible_duplicado : null,
    resumen: quitarDatosPersonales(c.resumen || entrada.asunto || "").slice(0, 200),
    justificacion: quitarDatosPersonales(c.justificacion || "").slice(0, 300)
  };

  const motivos = [];
  if (final.motivo_escalamiento) motivos.push(final.motivo_escalamiento);

  // 2. Si la salida no fue válida, siempre a revisión humana
  if (reglas.some((r) => r.endsWith("_invalida") || r.endsWith("_invalido"))) {
    motivos.push("La salida del agente no cumplió el esquema; requiere clasificación manual");
  }

  // 3. Umbral de confianza
  if (confianza < UMBRAL_CONFIANZA) {
    reglas.push("confianza_baja");
    motivos.push(`Confianza ${confianza.toFixed(2)} menor a ${UMBRAL_CONFIANZA}`);
  }

  // 4. Palabras de riesgo sobre el texto ORIGINAL (no sobre lo que dijo el modelo)
  const textoNorm = normalizar(`${entrada.asunto || ""} ${entrada.texto || ""}`);
  for (const regla of REGLAS_RIESGO) {
    if (regla.patrones.some((p) => p.test(textoNorm))) {
      reglas.push(regla.id);
      motivos.push(regla.motivo);
      if (regla.id !== "judicial") final.prioridad = "alta";
    }
  }

  // 5. Posible inyección de instrucciones
  if (PATRONES_INYECCION.some((p) => p.test(textoNorm))) {
    reglas.push("posible_inyeccion");
    motivos.push("Posible inyección de instrucciones en el texto de la PQRS");
    // No se confía en el texto que el modelo produjo bajo una posible manipulación
    final.resumen = quitarDatosPersonales(entrada.asunto || "PQRS pendiente de revisión").slice(0, 200);
    final.justificacion = "Clasificación pendiente de revisión humana por posible inyección de instrucciones.";
  }

  const motivosUnicos = [...new Set(motivos)];
  const escalarPorCodigo = motivosUnicos.length > 0 && !(c.escalar === true && motivosUnicos.length === 1 && motivosUnicos[0] === final.motivo_escalamiento);
  if (motivosUnicos.length > 0) {
    final.escalar = true;
    final.motivo_escalamiento = motivosUnicos.join("; ").slice(0, 200);
  }

  // 6. PQRS anónima: el resumen nunca debe describir a quien la presenta
  if (entrada.anonimo === true) reglas.push("anonima_sin_datos_personales");

  return {
    clasificacion: final,
    plazo_dias_habiles: PLAZOS[final.tipo],
    requiere_revision_humana: final.escalar,
    reglas_aplicadas: reglas,
    corregido_por_codigo: escalarPorCodigo || reglas.some((r) => r.includes("invalid")),
    salida_modelo: salidaModelo
  };
}

function armarBitacora(entrada, resultado, extra = {}) {
  // La bitácora NO guarda el texto ni datos del ciudadano: el texto ya está en la tabla pqrs
  // y se relaciona por radicado. Así una denuncia anónima tampoco deja rastro aquí.
  return {
    radicado: entrada.radicado,
    fecha_hora: new Date().toISOString(),
    modelo: extra.modelo || null,
    canal: entrada.canal || null,
    anonimo: entrada.anonimo === true,
    tipo: resultado.clasificacion.tipo,
    dependencia: resultado.clasificacion.dependencia,
    prioridad: resultado.clasificacion.prioridad,
    confianza: resultado.clasificacion.confianza,
    escalada: resultado.clasificacion.escalar,
    motivo_escalamiento: resultado.clasificacion.motivo_escalamiento,
    posible_duplicado: resultado.clasificacion.posible_duplicado,
    reglas_aplicadas: resultado.reglas_aplicadas,
    corregido_por_codigo: resultado.corregido_por_codigo,
    salida_modelo: resultado.salida_modelo,
    salida_final: resultado.clasificacion
  };
}

// ---------- Ejecución dentro de n8n ----------
if (typeof $input !== "undefined") {
  const entrada = $(NOMBRE_NODO_ENTRADA).item.json;
  const resultado = validarClasificacion(entrada, $json.output ?? $json);
  return {
    json: {
      radicado: entrada.radicado,
      ...resultado.clasificacion,
      plazo_dias_habiles: resultado.plazo_dias_habiles,
      requiere_revision_humana: resultado.requiere_revision_humana,
      bitacora: armarBitacora(entrada, resultado, { modelo: "configurar-nombre-del-modelo" })
    }
  };
}

// ---------- Exportación para pruebas con Node ----------
if (typeof module !== "undefined") {
  module.exports = { validarClasificacion, armarBitacora, normalizar, PLAZOS };
}
