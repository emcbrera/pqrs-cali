const NOMBRE_NODO_ENTRADA = "Preparar entrada agente";
const UMBRAL_CONFIANZA = 0.7;

const TIPOS = ["petición", "queja", "reclamo", "sugerencia", "denuncia", "solicitud de información", "consulta"];
const DEPENDENCIAS = ["Hacienda", "Obras", "Salud", "Educación", "Gobierno", "Movilidad"];
const PRIORIDADES = ["alta", "media", "baja"];
const PLAZOS = {
  "petición": 15, "queja": 15, "reclamo": 15, "sugerencia": 15, "denuncia": 15,
  "solicitud de información": 10, "consulta": 30
};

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

function normalizar(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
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

function quitarDatosPersonales(t) {
  return String(t || "")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[correo omitido]")
    .replace(/\b3\d{9}\b/g, "[teléfono omitido]")
    .replace(/\b\d{1,3}(\.\d{3}){2,3}\b|\b\d{7,10}\b/g, "[número omitido]");
}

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

  if (reglas.some((r) => r.endsWith("_invalida") || r.endsWith("_invalido"))) {
    motivos.push("La salida del agente no cumplió el esquema; requiere clasificación manual");
  }

  if (confianza < UMBRAL_CONFIANZA) {
    reglas.push("confianza_baja");
    motivos.push(`Confianza ${confianza.toFixed(2)} menor a ${UMBRAL_CONFIANZA}`);
  }

  const textoNorm = normalizar(`${entrada.asunto || ""} ${entrada.texto || ""}`);
  for (const regla of REGLAS_RIESGO) {
    if (regla.patrones.some((p) => p.test(textoNorm))) {
      reglas.push(regla.id);
      motivos.push(regla.motivo);
      if (regla.id !== "judicial") final.prioridad = "alta";
    }
  }

  if (PATRONES_INYECCION.some((p) => p.test(textoNorm))) {
    reglas.push("posible_inyeccion");
    motivos.push("Posible inyección de instrucciones en el texto de la PQRS");
    final.resumen = quitarDatosPersonales(entrada.asunto || "PQRS pendiente de revisión").slice(0, 200);
    final.justificacion = "Clasificación pendiente de revisión humana por posible inyección de instrucciones.";
  }

  const motivosUnicos = [...new Set(motivos)];
  const escalarPorCodigo = motivosUnicos.length > 0 && !(c.escalar === true && motivosUnicos.length === 1 && motivosUnicos[0] === final.motivo_escalamiento);
  if (motivosUnicos.length > 0) {
    final.escalar = true;
    final.motivo_escalamiento = motivosUnicos.join("; ").slice(0, 200);
  }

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

const entrada = $(NOMBRE_NODO_ENTRADA).item.json;
const resultado = validarClasificacion(entrada, $json.output ?? $json);
return {
  json: {
    radicado: entrada.radicado,
    ...resultado.clasificacion,
    plazo_dias_habiles: resultado.plazo_dias_habiles,
    requiere_revision_humana: resultado.requiere_revision_humana,
    bitacora: armarBitacora(entrada, resultado, { modelo: "gemini-3.1-flash-lite" })
  }
};
