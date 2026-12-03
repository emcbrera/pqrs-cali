import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const resultado = dotenv.config({ path: path.join(AQUI, ".env"), quiet: true });
if (resultado.error) console.error("No pude leer .env:", resultado.error.message);



import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const TIPOS = {
  "petición": "peticion",
  queja: "queja",
  reclamo: "reclamo",
  sugerencia: "sugerencia",
  denuncia: "denuncia",
  "solicitud de información": "solicitud_informacion",
  consulta: "consulta",
};
const PLAZOS = {
  peticion: 15,
  queja: 15,
  reclamo: 15,
  sugerencia: 15,
  denuncia: 15,
  solicitud_informacion: 10,
  consulta: 30,
};
const TIPO_NOMBRE = Object.fromEntries(
  Object.entries(TIPOS).map(([nombre, codigo]) => [codigo, nombre]),
);
const DEPENDENCIAS = {
  Hacienda: "hacienda",
  Obras: "obras",
  Salud: "salud",
  Educación: "educacion",
  Gobierno: "gobierno",
  Movilidad: "movilidad",
};
const DEPENDENCIA_NOMBRE = Object.fromEntries(
  Object.entries(DEPENDENCIAS).map(([nombre, codigo]) => [codigo, nombre]),
);
const DEPENDENCIAS_PERMITIDAS = Object.values(DEPENDENCIAS);
const CAMPOS_PUBLICOS =
  "radicado, fecha_radicacion, fecha_limite, tipo, dependencia, asunto, estado";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const dependenciaAsignada = process.env.PQRS_DEPENDENCIA;
const funcionarioConfigurado = process.env.PQRS_FUNCIONARIO;

if (!supabaseUrl || !serviceRoleKey || !dependenciaAsignada) {
  throw new Error(
    "Configura SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y PQRS_DEPENDENCIA en mi-mcp-server/.env",
  );
}
if (serviceRoleKey.startsWith("sb_publishable_")) {
  throw new Error(
    "SUPABASE_SERVICE_ROLE_KEY contiene una clave publishable; usa una clave server-side service_role o sb_secret_.",
  );
}
if (!DEPENDENCIAS_PERMITIDAS.includes(dependenciaAsignada)) {
  throw new Error(`PQRS_DEPENDENCIA no válida: ${dependenciaAsignada}`);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const server = new McpServer({ name: "pqrs-server", version: "1.0.0" });
const texto = (datos) => ({
  content: [{ type: "text", text: JSON.stringify(datos, null, 2) }],
});

function hoyColombia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
    new Date(),
  );
}

function fechaColombia(valor) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(
    new Date(valor),
  );
}

function inicioDiaColombia(fecha) {
  return new Date(`${fecha}T00:00:00-05:00`).toISOString();
}

function sumarDias(fecha, dias) {
  const resultado = new Date(`${fecha}T00:00:00Z`);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

function pascua(anio) {
  const g = anio % 19;
  const c = Math.floor(anio / 100);
  const r = anio % 100;
  const h = (19 * g + c - Math.floor(c / 4) -
    Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (c % 4) + 2 * Math.floor(r / 4) - h - (r % 4)) % 7;
  const m = Math.floor((g + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${anio}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
}

function festivos(anio) {
  const fijos = [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]];
  const movibles = [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]];
  if (anio >= 2026) movibles.push([7, 9]);

  const trasladarAlLunes = (fecha) => {
    const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
    return sumarDias(fecha, (8 - dia) % 7);
  };
  const pascuaFecha = pascua(anio);
  const movilesDePascua = [-3, -2, 43, 64, 71].map((dias) =>
    sumarDias(pascuaFecha, dias),
  );

  return new Set([
    ...fijos.map(([mes, dia]) =>
      `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
    ),
    ...movibles.map(([mes, dia]) =>
      trasladarAlLunes(
        `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
      ),
    ),
    ...movilesDePascua,
  ]);
}

function esDiaHabil(fecha, festivosAnio) {
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return dia !== 0 && dia !== 6 && !festivosAnio.has(fecha);
}

function sumarDiasHabiles(desde, cantidad) {
  let fecha = desde;
  let contados = 0;
  const noLaboralesPorAnio = new Map();

  while (contados < cantidad) {
    fecha = sumarDias(fecha, 1);
    const anio = Number(fecha.slice(0, 4));
    if (!noLaboralesPorAnio.has(anio)) {
      noLaboralesPorAnio.set(anio, festivos(anio));
    }
    if (esDiaHabil(fecha, noLaboralesPorAnio.get(anio))) contados += 1;
  }
  return fecha;
}

function diasHabilesEntre(desde, hasta) {
  let fecha = desde;
  let contados = 0;
  const noLaboralesPorAnio = new Map();

  while (fecha < hasta) {
    fecha = sumarDias(fecha, 1);
    const anio = Number(fecha.slice(0, 4));
    if (!noLaboralesPorAnio.has(anio)) {
      noLaboralesPorAnio.set(anio, festivos(anio));
    }
    if (esDiaHabil(fecha, noLaboralesPorAnio.get(anio))) contados += 1;
  }
  return contados;
}

function diasHabilesRestantes(limite, hoy = hoyColombia()) {
  if (limite >= hoy) return diasHabilesEntre(hoy, limite);
  return -diasHabilesEntre(limite, hoy);
}

function inicioSemana(fecha) {
  const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return sumarDias(fecha, -((dia + 6) % 7));
}

function validarFecha(valor, campo) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) ||
      new Date(`${valor}T00:00:00Z`).toISOString().slice(0, 10) !== valor) {
    throw new Error(`${campo} debe tener una fecha válida con formato AAAA-MM-DD.`);
  }
}

function presentar(fila) {
  return {
    ...fila,
    tipo: TIPO_NOMBRE[fila.tipo] ?? fila.tipo,
    dependencia: DEPENDENCIA_NOMBRE[fila.dependencia] ?? fila.dependencia,
  };
}

function estadisticasDe(filas, desde, hasta) {
  const respondidas = filas.filter((fila) => fila.fecha_respuesta);
  const diasRespuesta = respondidas.map((fila) =>
    diasHabilesEntre(
      fechaColombia(fila.fecha_radicacion),
      fechaColombia(fila.fecha_respuesta),
    ),
  );
  const porTipo = filas.reduce((conteo, fila) => {
    const tipo = TIPO_NOMBRE[fila.tipo] ?? fila.tipo;
    conteo[tipo] = (conteo[tipo] ?? 0) + 1;
    return conteo;
  }, {});
  const porcentajeEnPlazo = respondidas.length
    ? Math.round(
        (100 * respondidas.filter(
          (fila) => fechaColombia(fila.fecha_respuesta) <= fila.fecha_limite,
        ).length) / respondidas.length,
      )
    : null;

  return {
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
    dependencia: DEPENDENCIA_NOMBRE[dependenciaAsignada],
    total: filas.length,
    porcentaje_en_plazo_de_las_respondidas: porcentajeEnPlazo,
    por_tipo: porTipo,
    por_dependencia: {
      [DEPENDENCIA_NOMBRE[dependenciaAsignada]]: filas.length,
    },
    promedio_respuesta_dias_habiles: diasRespuesta.length
      ? Math.round((10 * diasRespuesta.reduce((a, b) => a + b, 0)) / diasRespuesta.length) / 10
      : null,
    vencidas_sin_responder: filas.filter(
      (fila) => fila.estado !== "respondida" && fila.fecha_limite < hoyColombia(),
    ).length,
  };
}

async function abiertas(desde, hasta) {
  let consulta = supabase
    .from("pqrs")
    .select(CAMPOS_PUBLICOS)
    .eq("dependencia", dependenciaAsignada)
    .neq("estado", "respondida")
    .order("fecha_limite", { ascending: true });

  if (desde) consulta = consulta.gte("fecha_limite", desde);
  if (hasta) consulta = consulta.lte("fecha_limite", hasta);

  const { data, error } = await consulta;
  if (error) throw new Error(`Error consultando PQRS en Supabase: ${error.message}`);
  return data.map(presentar);
}

async function siguienteConsecutivo(anio) {
  for (let intento = 0; intento < 100; intento += 1) {
    const { data: fila, error: errorLectura } = await supabase
      .from("consecutivos")
      .select("ultimo")
      .eq("anio", anio)
      .maybeSingle();
    if (errorLectura) {
      throw new Error(`Error leyendo consecutivos en Supabase: ${errorLectura.message}`);
    }

    if (fila) {
      const { data: actualizado, error: errorActualizacion } = await supabase
        .from("consecutivos")
        .update({ ultimo: fila.ultimo + 1 })
        .eq("anio", anio)
        .eq("ultimo", fila.ultimo)
        .select("ultimo")
        .maybeSingle();
      if (errorActualizacion) {
        throw new Error(`Error reservando consecutivo: ${errorActualizacion.message}`);
      }
      if (actualizado) return actualizado.ultimo;
      continue;
    }

    const { data: creado, error: errorCreacion } = await supabase
      .from("consecutivos")
      .insert({ anio, ultimo: 1 })
      .select("ultimo")
      .maybeSingle();
    if (!errorCreacion && creado) return creado.ultimo;
    if (errorCreacion?.code !== "23505") {
      throw new Error(`Error creando consecutivo: ${errorCreacion?.message ?? "sin resultado"}`);
    }
  }

  throw new Error("No fue posible reservar un consecutivo después de varios intentos.");
}

const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

server.tool(
  "radicar_pqrs",
  "Radica una PQRS en Supabase y devuelve el número y la fecha límite. La respuesta de fondo siempre la escribe un funcionario.",
  {
    tipo: z.enum(Object.keys(TIPOS)),
    dependencia: z.enum(Object.keys(DEPENDENCIAS)),
    asunto: z.string().min(5).max(200),
    texto: z.string().min(5),
    canal: z.enum(["correo", "formulario", "ventanilla", "redes sociales"]),
    anonima: z.boolean().default(false),
    ciudadano: z.object({
      nombre: z.string().optional(),
      documento: z.string().optional(),
      correo: z.string().email().optional(),
      telefono: z.string().optional(),
    }).optional(),
  },
  async (p) => {
    if (p.anonima && p.tipo !== "denuncia") {
      return { ...texto("Solo las denuncias pueden ser anónimas."), isError: true };
    }
    if (p.anonima && p.ciudadano) {
      return {
        ...texto("No envíes datos personales al radicar una denuncia anónima."),
        isError: true,
      };
    }
    if (!p.anonima && (
      !p.ciudadano?.nombre ||
      (!p.ciudadano?.correo && !p.ciudadano?.documento)
    )) {
      return {
        ...texto("Para una PQRS identificada se requiere nombre y correo o documento."),
        isError: true,
      };
    }

    const fechaRadicacion = hoyColombia();
    const fechaLimite = sumarDiasHabiles(
      fechaRadicacion,
      PLAZOS[TIPOS[p.tipo]],
    );

    let ciudadanoId = null;
    let pqrsCreada = false;
    let registro;

    try {
      if (!p.anonima) {
        const { data: ciudadano, error: errorCiudadano } = await supabase
          .from("ciudadanos")
          .insert({
            nombre: p.ciudadano.nombre,
            documento: p.ciudadano.documento ?? null,
            correo: p.ciudadano.correo ?? null,
            telefono: p.ciudadano.telefono ?? null,
          })
          .select("id")
          .single();
        if (errorCiudadano) {
          throw new Error(`Error guardando ciudadano en Supabase: ${errorCiudadano.message}`);
        }
        ciudadanoId = ciudadano.id;
      }

      for (let intento = 0; intento < 100; intento += 1) {
        const numero = await siguienteConsecutivo(Number(fechaRadicacion.slice(0, 4)));
        const radicado = `PQRS-${fechaRadicacion.slice(0, 4)}-${String(numero).padStart(4, "0")}`;
        const { data, error } = await supabase
          .from("pqrs")
          .insert({
            radicado,
            canal: p.canal === "redes sociales" ? "redes_sociales" : p.canal,
            tipo: TIPOS[p.tipo],
            dependencia: DEPENDENCIAS[p.dependencia],
            asunto: p.asunto,
            texto: p.texto,
            anonima: p.anonima,
            ciudadano_id: ciudadanoId,
            fecha_limite: fechaLimite,
            estado: "radicada",
          })
          .select("id, radicado")
          .single();

        if (!error) {
          registro = data;
          pqrsCreada = true;
          break;
        }
        if (error.code !== "23505") {
          throw new Error(`Error radicando PQRS en Supabase: ${error.message}`);
        }
      }

      if (!registro) {
        throw new Error("No fue posible generar un radicado único después de varios intentos.");
      }

      const { error: errorEvento } = await supabase.from("pqrs_eventos").insert({
        pqrs_id: registro.id,
        evento: "radicada",
        detalle: "PQRS radicada por el servidor MCP",
        actor: "mcp",
      });
      if (errorEvento) {
        throw new Error(
          `La PQRS ${registro.radicado} fue creada, pero no se pudo guardar su evento: ${errorEvento.message}`,
        );
      }
    } catch (error) {
      if (!pqrsCreada && ciudadanoId !== null) {
        const { error: errorLimpieza } = await supabase
          .from("ciudadanos")
          .delete()
          .eq("id", ciudadanoId);
        if (errorLimpieza) {
          throw new Error(
            `${error.message}; además, no se pudo limpiar el ciudadano creado: ${errorLimpieza.message}`,
          );
        }
      }
      throw error;
    }

    return texto({
      radicado: registro.radicado,
      fecha_limite: fechaLimite,
      acuse: `Su PQRS fue radicada con el número ${registro.radicado}. Fecha límite de respuesta: ${fechaLimite}.`,
    });
  },
);

server.tool(
  "pqrs_que_vencen",
  "Lista PQRS abiertas de la dependencia asignada al servidor cuya fecha límite cae en el rango indicado. Sin rango usa esta semana en Colombia.",
  { desde: fechaSchema.optional(), hasta: fechaSchema.optional() },
  async ({ desde, hasta }) => {
    const lunes = inicioSemana(hoyColombia());
    const fechaDesde = desde ?? lunes;
    const fechaHasta = hasta ?? sumarDias(lunes, 6);
    validarFecha(fechaDesde, "desde");
    validarFecha(fechaHasta, "hasta");
    if (fechaDesde > fechaHasta) throw new Error("'desde' no puede ser posterior a 'hasta'.");

    return texto({
      dependencia: DEPENDENCIA_NOMBRE[dependenciaAsignada],
      pqrs: await abiertas(fechaDesde, fechaHasta),
    });
  },
);

server.tool(
  "consultar_pqrs",
  "Consulta el estado, la dependencia y los días hábiles restantes de una PQRS asignada a la dependencia configurada en el servidor.",
  { radicado: z.string().regex(/^PQRS-\d{4}-\d{4,}$/) },
  async ({ radicado }) => {
    const { data, error } = await supabase
      .from("pqrs")
      .select(CAMPOS_PUBLICOS)
      .eq("radicado", radicado)
      .eq("dependencia", dependenciaAsignada)
      .maybeSingle();
    if (error) throw new Error(`Error consultando PQRS en Supabase: ${error.message}`);
    if (!data) {
      return {
        ...texto("No se encontró una PQRS con ese radicado en la dependencia asignada."),
        isError: true,
      };
    }

    return texto({
      ...presentar(data),
      dias_habiles_restantes: diasHabilesRestantes(data.fecha_limite),
    });
  },
);

server.tool(
  "listar_por_vencer",
  "Lista PQRS abiertas de la dependencia asignada que vencen hoy o dentro del número indicado de días hábiles.",
  { dias: z.number().int().min(1).max(60) },
  async ({ dias }) => {
    const hoy = hoyColombia();
    const limite = sumarDiasHabiles(hoy, dias);
    return texto({
      dependencia: DEPENDENCIA_NOMBRE[dependenciaAsignada],
      dias_habiles: dias,
      pqrs: await abiertas(hoy, limite),
    });
  },
);

server.tool(
  "asignar_dependencia",
  "Cambia o confirma la dependencia de una PQRS que actualmente pertenece a la dependencia configurada en este servidor.",
  {
    radicado: z.string().regex(/^PQRS-\d{4}-\d{4,}$/),
    dependencia: z.enum(Object.keys(DEPENDENCIAS)),
  },
  async ({ radicado, dependencia }) => {
    const { data: actual, error: errorLectura } = await supabase
      .from("pqrs")
      .select("id, radicado, dependencia")
      .eq("radicado", radicado)
      .eq("dependencia", dependenciaAsignada)
      .maybeSingle();
    if (errorLectura) {
      throw new Error(`Error consultando asignación en Supabase: ${errorLectura.message}`);
    }
    if (!actual) {
      return {
        ...texto("No se encontró una PQRS asignada a la dependencia actual."),
        isError: true,
      };
    }

    const nuevaDependencia = DEPENDENCIAS[dependencia];
    if (actual.dependencia === nuevaDependencia) {
      return texto({
        radicado,
        dependencia: DEPENDENCIA_NOMBRE[nuevaDependencia],
        mensaje: "La PQRS ya está asignada a esa dependencia.",
      });
    }

    const { data: actualizada, error: errorActualizacion } = await supabase
      .from("pqrs")
      .update({ dependencia: nuevaDependencia })
      .eq("id", actual.id)
      .eq("dependencia", dependenciaAsignada)
      .select("id, radicado, dependencia")
      .maybeSingle();
    if (errorActualizacion) {
      throw new Error(`Error actualizando dependencia: ${errorActualizacion.message}`);
    }
    if (!actualizada) {
      throw new Error("La asignación cambió mientras se procesaba la solicitud; vuelve a consultar.");
    }

    const { error: errorEvento } = await supabase.from("pqrs_eventos").insert({
      pqrs_id: actualizada.id,
      evento: "dependencia_cambiada",
      detalle: `${DEPENDENCIA_NOMBRE[actual.dependencia]} → ${dependencia}`,
      actor: funcionarioConfigurado ?? "mcp",
    });
    if (errorEvento) {
      throw new Error(
        `La PQRS ${radicado} cambió de dependencia, pero no se pudo registrar el evento: ${errorEvento.message}`,
      );
    }

    return texto({
      radicado,
      dependencia: DEPENDENCIA_NOMBRE[nuevaDependencia],
      mensaje: "Dependencia actualizada.",
    });
  },
);

server.tool(
  "registrar_respuesta",
  "Guarda el texto final escrito y aprobado por el funcionario; esta herramienta no redacta la respuesta de fondo.",
  {
    radicado: z.string().regex(/^PQRS-\d{4}-\d{4,}$/),
    texto: z.string().min(5),
  },
  async ({ radicado, texto: respuesta }) => {
    if (!funcionarioConfigurado) {
      return {
        ...texto("Configura PQRS_FUNCIONARIO en el entorno local para registrar la autoría."),
        isError: true,
      };
    }

    const { data: actualizada, error } = await supabase
      .from("pqrs")
      .update({
        estado: "respondida",
        fecha_respuesta: new Date().toISOString(),
        respuesta_texto: respuesta,
        funcionario: funcionarioConfigurado,
      })
      .eq("radicado", radicado)
      .eq("dependencia", dependenciaAsignada)
      .neq("estado", "respondida")
      .select("id, radicado")
      .maybeSingle();
    if (error) throw new Error(`Error registrando respuesta: ${error.message}`);
    if (!actualizada) {
      return {
        ...texto("No se encontró una PQRS abierta con ese radicado en la dependencia asignada."),
        isError: true,
      };
    }

    const { error: errorEvento } = await supabase.from("pqrs_eventos").insert({
      pqrs_id: actualizada.id,
      evento: "respondida",
      detalle: `Respuesta registrada por ${funcionarioConfigurado}`,
      actor: funcionarioConfigurado,
    });
    if (errorEvento) {
      throw new Error(
        `La PQRS ${radicado} quedó respondida, pero no se pudo registrar el evento: ${errorEvento.message}`,
      );
    }

    return texto({
      radicado: actualizada.radicado,
      estado: "respondida",
      funcionario: funcionarioConfigurado,
    });
  },
);

server.tool(
  "alertas_de_vencimiento",
  "Lista PQRS abiertas de la dependencia asignada a las que les faltan entre 0 y 3 días hábiles.",
  {},
  async () => {
    const filas = await abiertas();
    const alertas = filas.map((fila) => ({
      ...fila,
      dias_habiles_restantes: diasHabilesRestantes(fila.fecha_limite),
    }));
    return texto(alertas.filter((fila) => fila.dias_habiles_restantes >= 0 &&
      fila.dias_habiles_restantes <= 3));
  },
);

server.tool(
  "indicadores",
  "Indicadores de la dependencia asignada al servidor: porcentaje respondido en plazo, conteos por tipo y tiempo promedio de respuesta en días hábiles, y vencidas.",
  {},
  async () => {
    const { data: filas, error } = await supabase
      .from("pqrs")
      .select("tipo, fecha_limite, fecha_radicacion, fecha_respuesta, estado")
      .eq("dependencia", dependenciaAsignada);
    if (error) throw new Error(`Error consultando indicadores: ${error.message}`);

    return texto(estadisticasDe(filas));
  },
);

server.tool(
  "estadisticas_pqrs",
  "Calcula conteos por tipo y dependencia, cumplimiento de plazo, promedio de respuesta y vencidas dentro del rango de radicación.",
  {
    desde: fechaSchema,
    hasta: fechaSchema,
  },
  async ({ desde, hasta }) => {
    validarFecha(desde, "desde");
    validarFecha(hasta, "hasta");
    if (desde > hasta) throw new Error("'desde' no puede ser posterior a 'hasta'.");

    const { data: filas, error } = await supabase
      .from("pqrs")
      .select("tipo, dependencia, fecha_limite, fecha_radicacion, fecha_respuesta, estado")
      .eq("dependencia", dependenciaAsignada)
      .gte("fecha_radicacion", inicioDiaColombia(desde))
      .lt("fecha_radicacion", inicioDiaColombia(sumarDias(hasta, 1)));
    if (error) throw new Error(`Error consultando estadísticas: ${error.message}`);

    return texto(estadisticasDe(filas, desde, hasta));
  },
);

await server.connect(new StdioServerTransport());
