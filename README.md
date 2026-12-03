# Sistema de PQRS · Alcaldía de Cali

Proyecto final · Seminario de Actualización 2026-2 · UNIAJC
Caso 3 · Oficina de PQRS de una alcaldía (caso y datos ficticios)

## 1. El caso

La Alcaldía de Cali Esperanza (ficticia) recibe unas 40 PQRS diarias por correo, ventanilla y redes sociales. Se reparten a mano entre las dependencias y muchas se responden después del plazo legal, lo que genera tutelas y sanciones

| Tipo de PQRS | Plazo (días hábiles) |
|---|---|
| Petición, queja, reclamo, sugerencia, denuncia | 15 |
| Solicitud de información | 10 |
| Consulta | 30 |

## 2. Equipo y roles

| Rol | Integrante | Carpeta |
|---|---|---|
| Integración y automatización | _nombre_ | /automatizacion |
| Agente de IA | _nombre_ | /agente |
| Servidor MCP | _nombre_ | /mcp |
| Datos, calidad y documentación | _nombre_ | /datos, /seguridad |
| Líder (además de su rol) | _nombre_ | Tablero y entregas |

## 3. Arquitectura

```mermaid
flowchart LR
    F[Formulario web] --> N
    C[Correo] --> N
    subgraph N[n8n local en Docker]
        V[Valida datos] --> A[Agente IA<br/>clasifica tipo y dependencia]
        A --> R[radicar_pqrs]
        R --> K[Acuse de recibo<br/>con fecha límite]
        S[Tarea diaria<br/>alertas a 3 días hábiles]
    end
    R --> DB[(Supabase<br/>PostgreSQL)]
    S --> DB
    S --> M[Correo a la dependencia]
    DB <--> MCP[Servidor MCP propio<br/>Node.js + zod]
    MCP <--> CD[Claude Desktop<br/>funcionarios]
    DB --> I[Indicadores]
```

**Decisión de diseño:** El cálculo de la fecha límite en días hábiles, el consecutivo del radicado y las reglas de anonimato viven en funciones de la base de datos (sumar_dias_habiles y radicar_pqrs), no en n8n ni en el servidor MCP. Las PQRS entran por dos caminos: el formulario o el correo, a través de n8n, y Claude Desktop, a través del MCP. Ambos llaman a la misma función, así que una PQRS siempre recibe la misma fecha límite sin importar por dónde llegó. Esto evita mantener la regla duplicada en dos lenguajes, permite actualizar los festivos con solo agregar una fila a la tabla festivos y garantiza que el consecutivo no se repita aunque lleguen dos solicitudes al mismo tiempo. Además, la base rechaza por sí misma una denuncia anónima con datos personales, aunque alguna de las piezas externas falle. La herramienta radicar_pqrs del MCP conserva su papel: valida los datos con zod y delega el cálculo a la base.

| Pieza | Herramienta |
|---|---|
| Automatización | n8n local en Docker |
| Agente de IA | Nodo AI Agent de n8n |
| Servidor MCP | Node.js + SDK oficial + zod |
| Datos | Supabase (PostgreSQL) |

## 4. Cómo ejecutar

1. Crear un proyecto en Supabase.
2. Ejecutar en orden los archivos de `/datos` en el SQL Editor: 01 al 06.
3. Copiar `.env.example` como `.env` y poner la cadena de conexión.

## 5. Bitácora de uso de IA

| Fecha | Herramienta | Para qué se usó | Revisó |
|---|---|---|---|
| 2026-12-02 | Claude | Guía paso a paso del modelo de datos y funciones SQL | Eimy |
| 2026-12-02 | Claude | Redacción del párrafo de decisión de diseño | Eimy |