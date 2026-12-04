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

| Rol                            | Integrante       | Carpeta            |
|-----------------------------   |------------------|--------------------|
| Integración y automatización   | Eimy Cabrera     | /automatizacion    |
| Agente de IA                   | Felipe Foronda   | /agente            |
| Servidor MCP                   | Cristián López   | /mcp               |
| Datos, calidad y documentación | Eimy Cabrera     | /datos, /seguridad |
| Líder (además de su rol)       | Cristián López   | Tablero y entregas |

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

**Decisión de diseño:** 
Decisión de diseño: La radicación por formulario y correo se hace con la función radicar_pqrs de la base de datos, que valida los datos, aplica el anonimato, genera el consecutivo sin repetir números y calcula la fecha límite con sumar_dias_habiles y la tabla festivos. Los indicadores, el semáforo y las alertas también se calculan en la base. El servidor MCP accede por la Data API de Supabase, con una clave secreta exclusiva del servidor, y tiene su propia implementación en JavaScript del cálculo de días hábiles con la misma regla de festivos de Colombia (Ley Emiliani y Ley 2578 de 2026). Para garantizar que ambas implementaciones coinciden, se documenta una prueba que compara las fechas límite calculadas por la base y por el MCP para todos los días del año.

| Pieza          | Herramienta                 |
|----------------|-----------------------------|
| Automatización | n8n local en Docker         |
| Agente de IA   | Nodo AI Agent de n8n        |
| Servidor MCP   | Node.js + SDK oficial + zod |
| Datos          | Supabase (PostgreSQL)       |

## 4. Cómo ejecutar

1. Crear un proyecto en Supabase.
2. Ejecutar en orden los archivos de `/datos` en el SQL Editor: 01 al 06.
3. Copiar `.env.example` como `.env` y poner la cadena de conexión.

## 5. Bitácora de uso de IA

| Fecha      | Herramienta | Para qué se usó                                      | Revisó |
|------------|-------------|------------------------------------------------------|--------|
| 2026-12-02 | Claude      | Guía paso a paso del modelo de datos y funciones SQL | Eimy   |
| 2026-12-02 | Claude      | Redacción del párrafo de decisión de diseño          | Eimy   |

## Funcionalidades

El servidor MCP permite:

- Radicar PQRS identificadas o denuncias anónimas.
- Generar radicados y calcular fechas límite en días hábiles de Colombia.
- Consultar PQRS por radicado y listar las próximas a vencer.
- Cambiar la dependencia asignada y registrar respuestas de funcionarios.
- Consultar alertas, indicadores y estadísticas por periodo.

Las operaciones registran eventos asociados a cada PQRS. Los datos personales
de los ciudadanos se guardan en una tabla separada de las solicitudes.

## Contenido del proyecto

- `mcp/`: servidor MCP en JavaScript con módulos ES, integración con la Data
  API de Supabase y validación de entradas mediante Zod.
- `datos/01_catalogos.sql`: catálogos de dependencias, tipos de PQRS y festivos
  colombianos para 2026 y 2027.
- `datos/02_tablas.sql`: tablas de ciudadanos, PQRS, consecutivos, eventos y
  bitácora del agente, con sus relaciones y restricciones.
- `datos/03_funciones_dias_habiles.sql`: funciones SQL para fechas de Colombia
  y cálculos de días hábiles.
- `datos/04_permisos_data_api.sql`: permisos de la Data API y configuración de
  RLS para las tablas actuales.
- `seguridad/matriz.md`: superficies de acceso, controles y riesgos residuales.
- `agente/` y `automatizacion/`: carpetas preparadas para componentes futuros.

El cálculo de días hábiles está implementado tanto en el servidor como en SQL.
