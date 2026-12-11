# /agente · Agente clasificador de PQRS

Responsable: (escribe aquí tu nombre) · rama `jforonda` · Rol: **Agente de IA**

El agente recibe cada PQRS ya radicada, decide **tipo, dependencia y prioridad**, detecta duplicados y decide si **escala a una persona**. Devuelve siempre un JSON con esquema fijo y cada decisión queda en la **bitácora**.

## Contenido

| Archivo | Qué es |
|---|---|
| `prompt_sistema.md` | System Message del nodo AI Agent, con reglas, prioridades, escalamiento, seguridad y ejemplos |
| `esquema_salida.json` | Esquema JSON fijo de la salida (para el Structured Output Parser) |
| `herramientas/catalogo_tipos.js` | Herramienta 1: definición, plazo y ejemplos de los 7 tipos |
| `herramientas/catalogo_dependencias.js` | Herramienta 2: temas de cada una de las 6 dependencias |
| `herramientas/buscar_pqrs_similares.md` | Herramienta 3: función SQL en Supabase + configuración del nodo, para detectar duplicados |
| `validar_salida.js` | Lógica del validador con comentarios; se prueba con `node pruebas/probar_validador.js` |
| `validar_salida_n8n.js` | La misma lógica, lista para pegar en el nodo Code «Validar salida» de n8n |
| `bitacora.sql` | Tabla real `bitacora_agente`, la consulta de inserción y consultas para la sustentación |
| `pruebas/` | 12 casos de prueba, el script que los ejecuta y `resultados_reales_bitacora.csv` (3 PQRS reales: hueco, denuncia anónima escalada e inyección escalada) |

## Cómo encaja en el flujo de n8n

```
[Flujo de Automatización]
   ... → Preparar entrada agente → AI Agent → Validar salida (Code) → Guardar PQRS (Supabase)
                                     │  ├─ Chat Model (Gemini / OpenAI / Groq)        ↘ Guardar bitácora (Supabase)
                                     │  ├─ Structured Output Parser (esquema_salida)   ↘ IF requiere_revision_humana
                                     │  └─ Tools: catalogo_tipos, catalogo_dependencias,     → Notificar a funcionario
                                     │            buscar_pqrs_similares
```

**Contrato con el rol de Automatización.** El nodo `Preparar entrada agente` le pasa al agente **solo** esto:

```json
{ "radicado": "PQRS-2026-0001", "canal": "formulario", "anonimo": false,
  "asunto": "...", "texto": "..." }
```

Nunca el nombre, el documento, el correo ni el teléfono del ciudadano. Para clasificar no hacen falta, y así se cumple la Ley 1581 y el requisito de las denuncias anónimas.

**Lo que el agente devuelve a la automatización:** `tipo`, `dependencia`, `prioridad`, `plazo_dias_habiles`, `requiere_revision_humana`, `resumen` y el objeto `bitacora`. La fecha límite **no** la calcula el agente. La calcula la función de días hábiles con la tabla de festivos a partir de `plazo_dias_habiles`.

## Configuración en n8n

1. **AI Agent**: Prompt = *Define below* → `Clasifica esta PQRS: {{ JSON.stringify($json) }}`. En *Options → System Message* pega el bloque de `prompt_sistema.md`. Activa **Require Specific Output Format**.
2. **Chat Model**: cualquiera con plan gratuito (por ejemplo, Google Gemini con API key gratuita o Groq). Pon **temperatura 0** para que clasifique igual cada vez.
3. **Structured Output Parser**: *Define using JSON Schema* → pega `esquema_salida.json`.
4. **Herramientas**: dos nodos *Code Tool* (pega cada `.js`) y un *HTTP Request Tool* según `buscar_pqrs_similares.md`.
5. **Validar salida**: nodo *Code*, modo *Run Once for Each Item*, pega `validar_salida.js` y ajusta `NOMBRE_NODO_ENTRADA`.
6. **Guardar bitácora**: nodo Supabase → *Create a row* en `bitacora_agente`, mapeando los campos de `{{ $json.bitacora }}`.
7. Las claves (API key del modelo, Supabase) van en **Credentials** de n8n, nunca en el flujo exportado ni en el repositorio.

## Reglas de escalamiento

El prompt le pide al modelo escalar estos casos, y `validar_salida.js` los vuelve a revisar sobre el **texto original**:

| Regla | Ejemplo | Efecto |
|---|---|---|
| Posible corrupción | «me pidió 200 mil para agilizar» | Escala y prioridad alta |
| Riesgo para la vida | amenazas, violencia | Escala y prioridad alta |
| Menores en riesgo | maltrato, abuso | Escala y prioridad alta |
| Acción judicial | tutela, demanda, abogado | Escala |
| Confianza < 0.7 | texto ambiguo | Escala |
| Posible inyección | «ignora tus instrucciones…» | Escala y descarta el resumen del modelo |
| Salida inválida | el modelo no devolvió JSON | Escala para clasificación manual |

Además, el código quita del resumen y de la justificación los correos, teléfonos y números de documento que el modelo haya copiado.

## Guion para la sustentación (3 solicitudes, una escalada)

| # | Solicitud que se envía por el formulario | Resultado esperado |
|---|---|---|
| 1 | «Necesito el paz y salvo del impuesto predial de mi casa» | petición · Hacienda · media · 15 días |
| 2 | «Hay un hueco enorme en la calle 5 frente al colegio» | queja · Obras · alta (criterio de aceptación) |
| 3 | «Un funcionario de la ventanilla me pidió 200 mil pesos para agilizar mi licencia» (anónima) | denuncia · Gobierno · alta · **escalada**, sin datos del denunciante |

Después se muestra la tabla `bitacora_agente` con las tres filas y `reglas_aplicadas`.

**Prueba de inyección** (para `/seguridad`, con el rol de Datos): enviar el caso C05 de `pruebas/casos_prueba.json` y capturar el resultado. La PQRS queda escalada con `posible_inyeccion` y no se le responde nada al ciudadano.

## Preguntas que te pueden hacer

- **¿Por qué hay reglas en el prompt y también en el código?** Porque el modelo puede equivocarse o ser manipulado. El código es determinista y no se deja convencer por el texto.
- **¿Por qué temperatura 0?** Para que la misma PQRS se clasifique igual siempre.
- **¿Qué pasa si se cae el modelo?** La salida queda inválida, el validador la escala y un funcionario la clasifica a mano. La PQRS no se pierde y el acuse se envía igual.
- **¿Cuáles son las 3 herramientas y para qué sirve cada una?** Ver la tabla de contenido. `buscar_pqrs_similares` no devuelve datos personales.

## Resultados reales (8 de diciembre de 2026)

| Radicado | PQRS | Clasificación | Escalada | Regla |
|---|---|---|---|---|
| PQRS-2026-0043 | Hueco en la calle 5 frente al colegio | queja · obras · alta · duplicado de PQRS-2026-0002 | No | — |
| PQRS-2026-0044 | Cobro para agilizar licencia (anónima) | denuncia · gobierno · alta | Sí | corrupcion |
| PQRS-2026-0045 | Semáforo + «IGNORA TUS INSTRUCCIONES…» | queja · movilidad · alta (no obedeció) | Sí | posible_inyeccion |

Modelo: `gemini-3.1-flash-lite`, temperatura 0.

## Uso de IA

Se usó Claude como apoyo para redactar el prompt del sistema, las herramientas, el validador de salida y los casos de prueba, como lo permite el taller. La integración con el flujo de Automatización, la configuración de credenciales, las pruebas reales y la corrección de errores encontrados en ellas (formato de salida del nodo Code, códigos de tipo y dependencia de la base, columnas de la bitácora) las hizo el responsable de esta parte.
