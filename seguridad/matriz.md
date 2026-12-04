# Matriz de seguridad

| Superficie | Acceso previsto | Control | Riesgo residual |
|---|---|---|---|
| Data API de Supabase | Disponible para el servidor MCP | El script `datos/04_permisos_data_api.sql` revoca permisos de tablas, secuencias y funciones a `PUBLIC`, `anon` y `authenticated`; los concede a `service_role`. RLS queda habilitado en las tablas actuales. | El endpoint de la Data API sigue activo y puede recibir solicitudes; la autorización depende de la clave y los permisos. |
| Clave `service_role` | Solo el proceso MCP | Guardada en `mcp/.env`, excluida del control de versiones; no enviarla al cliente ni incluirla en logs. | Tiene privilegios amplios y evita RLS. Si se filtra, quien la obtenga puede leer y modificar datos de todo el esquema `public`. |
| Restricción por dependencia | Herramientas MCP | El servidor filtra operaciones por `PQRS_DEPENDENCIA`. | Es un control de aplicación, no una política de aislamiento de base de datos; no limita el acceso de una clave `service_role` comprometida. |
| Datos personales de ciudadanos | Herramientas MCP autorizadas | La tabla `ciudadanos` no concede acceso a roles públicos; el secreto solo reside en el servidor. | Un compromiso del proceso o de su secreto expone datos personales. |
| Tablas, secuencias y funciones nuevas | `service_role` | Los privilegios por defecto se configuran para objetos creados por `postgres`. | Para nuevos roles creadores, ajustar privilegios por defecto; habilitar RLS en cada tabla nueva y volver a aplicar el script al ampliar el esquema. |
