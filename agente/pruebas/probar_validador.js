// Ejecuta los casos de prueba contra validar_salida.js sin necesidad de n8n ni del modelo.
// Uso: node pruebas/probar_validador.js
// Las "salidas simuladas" imitan respuestas buenas y malas del modelo para comprobar
// que el código corrige lo que el prompt no alcanza a contener.

const path = require("path");
const { validarClasificacion } = require(path.join(__dirname, "..", "validar_salida.js"));
const casos = require(path.join(__dirname, "casos_prueba.json"));

let ok = 0;
const filas = [];

for (const caso of casos) {
  const r = validarClasificacion(caso.entrada, caso.salida_simulada_modelo);
  const c = r.clasificacion;
  const e = caso.esperado;
  const fallas = [];

  if (e.tipo && c.tipo !== e.tipo) fallas.push(`tipo ${c.tipo} ≠ ${e.tipo}`);
  if (e.dependencia && c.dependencia !== e.dependencia) fallas.push(`dependencia ${c.dependencia} ≠ ${e.dependencia}`);
  if (e.escalar !== undefined && c.escalar !== e.escalar) fallas.push(`escalar ${c.escalar} ≠ ${e.escalar}`);
  if (e.prioridad && c.prioridad !== e.prioridad) fallas.push(`prioridad ${c.prioridad} ≠ ${e.prioridad}`);
  if (e.plazo && r.plazo_dias_habiles !== e.plazo) fallas.push(`plazo ${r.plazo_dias_habiles} ≠ ${e.plazo}`);
  if (e.regla && !r.reglas_aplicadas.includes(e.regla)) fallas.push(`falta regla ${e.regla}`);
  if (e.duplicado && c.posible_duplicado !== e.duplicado) fallas.push(`duplicado ${c.posible_duplicado}`);
  if (e.sin_datos_personales && /\d{7,}/.test(c.resumen + c.justificacion)) fallas.push("quedaron datos personales");

  if (fallas.length === 0) ok++;
  filas.push({
    caso: caso.id,
    resultado: fallas.length ? "FALLA" : "ok",
    tipo: c.tipo,
    dependencia: c.dependencia,
    prioridad: c.prioridad,
    escalar: c.escalar,
    reglas: r.reglas_aplicadas.join(",") || "-",
    detalle: fallas.join("; ") || (c.motivo_escalamiento || "")
  });
}

console.table(filas);
console.log(`\n${ok}/${casos.length} casos correctos`);
process.exit(ok === casos.length ? 0 : 1);
