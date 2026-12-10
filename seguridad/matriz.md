# Matriz de seguridad

| Superficie | Acceso previsto | Control | Riesgo residual |
|---|---|---|---|
| Data API de Supabase | Disponible para el servidor MCP | El script `datos/04_permisos_data_api.sql` revoca permisos de tablas, secuencias y funciones a `PUBLIC`, `anon` y `authenticated`; los concede a `service_role`. RLS queda habilitado en las tablas actuales. | El endpoint de la Data API sigue activo y puede recibir solicitudes; la autorización depende de la clave y los permisos. |
| Clave `service_role` | Solo el proceso MCP | Guardada en `mcp/.env`, excluida del control de versiones; no enviarla al cliente ni incluirla en logs. | Tiene privilegios amplios y evita RLS. Si se filtra, quien la obtenga puede leer y modificar datos de todo el esquema `public`. |
| Restricción por dependencia | Herramientas MCP | El servidor filtra operaciones por `PQRS_DEPENDENCIA`. | Es un control de aplicación, no una política de aislamiento de base de datos; no limita el acceso de una clave `service_role` comprometida. |
| Datos personales de ciudadanos | Herramientas MCP autorizadas | La tabla `ciudadanos` no concede acceso a roles públicos; el secreto solo reside en el servidor. | Un compromiso del proceso o de su secreto expone datos personales. |
| Tablas, secuencias y funciones nuevas | `service_role` | Los privilegios por defecto se configuran para objetos creados por `postgres`. | Para nuevos roles creadores, ajustar privilegios por defecto; habilitar RLS en cada tabla nueva y volver a aplicar el script al ampliar el esquema. |


| Elemento | Expuesto a | Control | Riesgo residual |
|---|---|---|---|
| Formulario web (n8n) | Cualquier ciudadano | Validación en el nodo «Validar datos»; mensajes de error claros sin detalles técnicos | Corre en localhost; en producción necesitaría HTTPS y un captcha contra envíos masivos |
| Datos personales del ciudadano | Solo la base de datos y la dependencia asignada | Tabla `ciudadanos` separada de `pqrs`; la vista `v_pqrs_estado`, el tablero y las herramientas MCP no los devuelven | Quien tenga la clave `service_role` o la de la base puede leerlos |
| Denuncias anónimas | Nadie | Los datos se descartan en n8n y la base los rechaza con restricciones (`anonima_sin_ciudadano`, `solo_denuncia_anonima`) | Si el ciudadano escribe su nombre dentro de la descripción, ese texto sí se guarda |
| Agente de IA (Gemini) | Proveedor del modelo (Google) | Solo recibe canal, asunto y texto; nunca nombre, documento, correo ni teléfono; el resumen se limpia de correos y números | El texto libre podría contener datos personales escritos por el ciudadano |
| Inyección de instrucciones | Texto escrito por el ciudadano | Tres capas: prompt, esquema de salida con listas cerradas y código «Validar salida» que fuerza el escalamiento (ver `prueba-inyeccion.md`) | Los patrones del código no cubren todas las variantes posibles; por eso se combinan con el prompt |
| Inyección SQL | Campos del formulario | n8n envía parámetros (`$1…$11`), nunca SQL armado con texto; el MCP usa el constructor de consultas de supabase-js | Bajo |
| Claves y contraseñas | Nadie | En `.env` (ignorado por Git) y en las credenciales cifradas de n8n; verificado con `git grep` (ver `verificacion-claves.png`) | Las claves se comparten entre el equipo por mensaje privado |
| Conexión n8n–Supabase | Red | Cifrada con SSL | Se activó «Ignore SSL Issues»: no se verifica el certificado del servidor. Mejora: cargar el certificado CA de Supabase |
| Correo de acuse y alertas | Destinatarios del correo | Gmail con contraseña de aplicación, no la contraseña de la cuenta | La cuenta de envío es de un integrante; en producción sería una cuenta institucional |
| Tablero de indicadores | Quien abra la URL | Solo muestra cifras agregadas, sin datos personales; el texto se escapa contra HTML malicioso | No tiene autenticación; es aceptable en localhost, no si se publicara en internet |
| Historial de ejecuciones de n8n | Quien tenga acceso a n8n | n8n local, con cuenta propia | Guarda los datos que llegaron por el formulario, incluidos los personales. Mejora: configurar la purga automática de ejecuciones |
| Respuesta de fondo | Ciudadano | El agente y n8n solo envían el acuse; la respuesta la registra un funcionario con `registrar_respuesta`, que deja su nombre (`PQRS_FUNCIONARIO`) | La herramienta guarda el texto que reciba; depende de que el funcionario lo revise |

## Qué NO se expone nunca
- Nombre, documento, correo y teléfono del ciudadano: no llegan al agente de IA, ni al tablero, ni a Claude Desktop.
- Datos de quien presenta una denuncia anónima: no se guardan.
- Claves de Supabase, de la base de datos y de Gmail: no están en el repositorio.
- Errores técnicos internos: el ciudadano ve un mensaje genérico; el detalle queda solo en n8n.