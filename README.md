# pqrs-cali

## Decisión de diseño

El servidor MCP accede a Supabase mediante la Data API y `@supabase/supabase-js`.
La Data API debe estar habilitada en el proyecto Supabase. Los permisos del
esquema `public` se limitan a `service_role`; `PUBLIC`, `anon` y `authenticated`
no reciben permisos sobre sus tablas, secuencias ni funciones. El servidor usa
la clave secreta `service_role` solo desde `mcp/.env`; nunca debe incluirse en
un cliente, repositorio o registro.

Esta alternativa evita cambiar las consultas del servidor, pero mantiene
duplicado en JavaScript y SQL el cálculo de días hábiles, por lo que ambos
cálculos deben mantenerse sincronizados. Además, `service_role` tiene acceso
amplio y omite RLS: los filtros por dependencia del MCP son controles de la
aplicación, no aislamiento impuesto por la base de datos. Consulta la
[matriz de seguridad](seguridad/matriz.md).

## Configuración de Supabase

1. Habilita la Data API en la configuración del proyecto Supabase.
2. Ejecuta, en orden, `datos/01_catalogos.sql`,
   `datos/02_tablas.sql`, `datos/03_funciones_dias_habiles.sql` y
   `datos/04_permisos_data_api.sql` en el SQL Editor con el rol `postgres`.
3. Crea `mcp/.env` con `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y
   `PQRS_DEPENDENCIA`. Usa una clave secreta `service_role` y no la publiques.
4. Instala y ejecuta el servidor desde la raíz del repositorio:

   ```powershell
   npm --prefix .\mcp install
   node .\mcp\pqrs-server.js
   ```

Vuelve a aplicar los permisos después de crear tablas, secuencias o funciones
nuevas en `public`. La política de permisos por defecto cubre objetos futuros
creados por `postgres`; habilita RLS también en cualquier tabla nueva.

## Validar el mcp
npx @modelcontextprotocol/inspector node pqrs-server.js
