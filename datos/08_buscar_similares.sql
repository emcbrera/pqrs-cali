-- 08_buscar_similares.sql · Búsqueda de PQRS parecidas para detectar duplicados

-- pg_trgm compara textos por similitud (tolera palabras de más, errores de digitación y órdenes distintos)
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION buscar_pqrs_similares(p_texto TEXT, p_limite INT DEFAULT 5)
RETURNS TABLE (radicado TEXT, asunto TEXT, tipo TEXT, dependencia TEXT, estado TEXT,
               fecha_radicacion DATE, similitud NUMERIC)
LANGUAGE sql STABLE
SET search_path = public, extensions
AS $$
    SELECT p.radicado, p.asunto, p.tipo, p.dependencia, p.estado,
           (p.fecha_radicacion AT TIME ZONE 'America/Bogota')::date,
           round(greatest(word_similarity(lower(p_texto), lower(p.asunto)),
                          word_similarity(lower(p.asunto), lower(p_texto)))::numeric, 2) AS similitud
      FROM pqrs p
     WHERE p.fecha_radicacion >= now() - interval '90 days'
       AND greatest(word_similarity(lower(p_texto), lower(p.asunto)),
                    word_similarity(lower(p.asunto), lower(p_texto))) >= 0.4
     ORDER BY similitud DESC
     LIMIT least(greatest(coalesce(p_limite, 5), 1), 10);
$$;