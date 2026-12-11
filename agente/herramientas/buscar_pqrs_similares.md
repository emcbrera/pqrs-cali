# Herramienta 3 del agente: `buscar_pqrs_similares`

Busca PQRS recientes con texto parecido para detectar duplicados (por ejemplo, diez vecinos reportando el mismo hueco). Solo devuelve datos **no personales**: radicado, asunto, tipo, dependencia, estado y fecha.

## 1. Función en Supabase (SQL Editor)

> Coordinar los nombres de columnas con quien tiene el rol de Datos.

```sql
create extension if not exists pg_trgm;

create or replace function buscar_pqrs_similares(p_texto text, p_dias int default 30)
returns table (
  radicado text,
  asunto text,
  tipo text,
  dependencia text,
  estado text,
  fecha_radicacion date,
  similitud real
)
language sql
stable
security definer
set search_path = public
as $$
  select p.radicado, p.asunto, p.tipo, p.dependencia, p.estado, p.fecha_radicacion,
         similarity(p.asunto, p_texto) as similitud
  from pqrs p
  where p.fecha_radicacion >= current_date - p_dias
    and similarity(p.asunto, p_texto) > 0.25
  order by similitud desc
  limit 5;
$$;

-- Solo la puede ejecutar el rol de servicio que usa n8n
revoke all on function buscar_pqrs_similares(text, int) from public, anon, authenticated;
grant execute on function buscar_pqrs_similares(text, int) to service_role;
```

La función **no** devuelve `ciudadano`, documento, correo ni teléfono: el agente no los necesita para detectar duplicados.

## 2. Nodo en n8n: "HTTP Request Tool" conectado al AI Agent

| Campo | Valor |
|---|---|
| Name | `buscar_pqrs_similares` |
| Description | `Busca PQRS de los últimos 30 días con asunto parecido al texto dado. Úsala siempre para detectar duplicados. Devuelve radicado, asunto, tipo, dependencia, estado y similitud (0 a 1).` |
| Method | `POST` |
| URL | `{{ $env.SUPABASE_URL }}/rest/v1/rpc/buscar_pqrs_similares` |
| Authentication | Predefined Credential Type → **Supabase API** (la clave queda en las credenciales de n8n, no en el flujo) |
| Send Body | JSON |
| Body | `{ "p_texto": "{{ $fromAI('texto', 'asunto o frase clave de la PQRS a comparar', 'string') }}" }` |

Si usas n8n en la nube y no tienes `$env`, escribe la URL del proyecto directamente (la URL no es secreta; la clave sí, y esa va en la credencial).

## 3. Cómo se interpreta

- `similitud` ≥ 0.6 y estado abierto → el agente pone ese radicado en `posible_duplicado`.
- No se fusionan ni se descartan PQRS automáticamente: cada ciudadano tiene derecho a su respuesta. El duplicado es solo una ayuda para el funcionario.
