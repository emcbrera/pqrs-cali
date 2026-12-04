# pqrs-cali

Proyecto para gestionar peticiones, quejas, reclamos y otras solicitudes
ciudadanas (PQRS) con un servidor MCP conectado a Supabase.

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
