-- Bitácora de decisiones del agente (tabla real del proyecto en Supabase)
-- La inserta el nodo "Guardar bitácora" de n8n después de radicar, con el radicado real.

create table public.bitacora_agente (
  id          bigserial not null,
  fecha       timestamp with time zone not null default now(),
  radicado    text null,
  entrada     text not null,     -- solo canal, si es anónima y asunto. NUNCA datos personales
  salida_json jsonb not null,    -- salida del modelo, salida final validada y reglas aplicadas
  tipo        text null,
  dependencia text null,
  confianza   numeric(3, 2) null,
  escalado    boolean not null default false,
  motivo      text null,
  modelo      text null,
  constraint bitacora_agente_pkey primary key (id),
  constraint bitacora_agente_radicado_fkey foreign key (radicado) references pqrs (radicado),
  constraint bitacora_agente_confianza_check check ((confianza >= 0) and (confianza <= 1))
);

-- Consulta del nodo "Guardar bitácora" en n8n
-- INSERT INTO bitacora_agente (radicado, entrada, salida_json, tipo, dependencia, confianza, escalado, motivo, modelo)
-- VALUES ($1, $2, $3::jsonb, $4, $5, $6::numeric, $7::boolean, $8, $9)
-- RETURNING id;

-- Consultas útiles para la sustentación
-- 1) Casos escalados y su motivo
select radicado, tipo, dependencia, motivo from bitacora_agente where escalado order by fecha desc;

-- 2) Reglas que aplicó el código
select regla, count(*) from bitacora_agente,
  jsonb_array_elements_text(salida_json->'reglas_aplicadas') as regla
group by regla order by 2 desc;

-- 3) Veces que el código corrigió o reforzó al modelo
select radicado, salida_json->'salida_modelo'->>'escalar' as modelo_escalo, escalado
from bitacora_agente where (salida_json->>'corregido_por_codigo')::boolean;
