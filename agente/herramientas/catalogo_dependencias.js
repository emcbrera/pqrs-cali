// Herramienta 2 del agente: catalogo_dependencias
// Nodo en n8n: "Code Tool" conectado al AI Agent (entrada "Tool").
//   Name:        catalogo_dependencias
//   Description: Devuelve los temas que atiende cada dependencia de la alcaldía. Úsala cuando no
//                tengas claro a qué dependencia asignar una PQRS.
//   Language:    JavaScript

const dependencias = [
  {
    dependencia: "Hacienda",
    temas: ["impuesto predial", "industria y comercio", "paz y salvo", "cobros y pagos a la alcaldía", "facturación", "devoluciones de dinero"]
  },
  {
    dependencia: "Obras",
    temas: ["huecos y vías", "andenes", "puentes", "alcantarillado y drenajes", "parques (infraestructura)", "alumbrado público", "construcciones públicas"]
  },
  {
    dependencia: "Salud",
    temas: ["puestos y centros de salud", "vacunación", "salud pública", "control de plagas y vectores", "establecimientos de alimentos", "afiliación al régimen subsidiado"]
  },
  {
    dependencia: "Educación",
    temas: ["cupos escolares", "colegios públicos (servicio educativo)", "docentes", "alimentación escolar", "transporte escolar", "becas"]
  },
  {
    dependencia: "Gobierno",
    temas: ["convivencia y ruido", "espacio público", "establecimientos comerciales (permisos de funcionamiento)", "conducta de funcionarios y control interno", "corrupción", "seguridad ciudadana", "temas que no encajan en otra dependencia"]
  },
  {
    dependencia: "Movilidad",
    temas: ["semáforos y señalización", "multas y comparendos de tránsito", "permisos de cargue y descargue", "transporte público", "licencias de conducción", "parqueo"]
  }
];

const reglas = [
  "Si un hueco o daño está frente a un colegio, sigue siendo Obras (es infraestructura), aunque mencione el colegio.",
  "Los cobros de tránsito (multas) son de Movilidad; los impuestos son de Hacienda.",
  "La conducta irregular de cualquier funcionario va a Gobierno (control interno), sin importar la dependencia donde trabaje."
];

return JSON.stringify({ dependencias, reglas });
