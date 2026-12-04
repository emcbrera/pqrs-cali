-- 06_indicadores.sql · Estado de cada PQRS e indicadores del caso

-- Estado "en vivo" de cada PQRS. NO expone datos personales.
CREATE OR REPLACE VIEW v_pqrs_estado WITH (security_invoker = on) AS
SELECT p.id, p.radicado,
       (p.fecha_radicacion AT TIME ZONE 'America/Bogota')::date AS fecha_radicacion,
       p.canal, p.tipo, t.nombre AS tipo_nombre,
       p.dependencia, d.nombre AS dependencia_nombre,
       p.asunto, p.anonima, p.estado, p.requiere_revision,
       t.plazo_dias_habiles, p.fecha_limite,
       (p.fecha_respuesta AT TIME ZONE 'America/Bogota')::date AS fecha_respuesta,
       CASE WHEN p.estado = 'respondida' THEN NULL
            ELSE dias_habiles_restantes(p.fecha_limite) END AS dias_habiles_restantes,
       CASE
           WHEN p.estado = 'respondida'
                AND (p.fecha_respuesta AT TIME ZONE 'America/Bogota')::date <= p.fecha_limite
                THEN 'respondida_a_tiempo'
           WHEN p.estado = 'respondida'                     THEN 'respondida_tarde'
           WHEN dias_habiles_restantes(p.fecha_limite) < 0  THEN 'vencida'
           WHEN dias_habiles_restantes(p.fecha_limite) <= 3 THEN 'por_vencer'
           ELSE 'a_tiempo'
       END AS semaforo
  FROM pqrs p
  JOIN tipos_pqrs   t ON t.codigo = p.tipo
  JOIN dependencias d ON d.codigo = p.dependencia;

-- Indicador 1: % de PQRS respondidas dentro del plazo
CREATE OR REPLACE VIEW ind_cumplimiento WITH (security_invoker = on) AS
SELECT count(*) FILTER (WHERE estado = 'respondida')            AS respondidas,
       count(*) FILTER (WHERE semaforo = 'respondida_a_tiempo') AS a_tiempo,
       round(100.0 * count(*) FILTER (WHERE semaforo = 'respondida_a_tiempo')
             / nullif(count(*) FILTER (WHERE estado = 'respondida'), 0), 1) AS porcentaje_a_tiempo
  FROM v_pqrs_estado;

-- Indicador 2: PQRS por tipo y por dependencia
CREATE OR REPLACE VIEW ind_por_tipo WITH (security_invoker = on) AS
SELECT tipo_nombre AS tipo, count(*) AS total
  FROM v_pqrs_estado GROUP BY tipo_nombre ORDER BY total DESC;

CREATE OR REPLACE VIEW ind_por_dependencia WITH (security_invoker = on) AS
SELECT dependencia_nombre AS dependencia,
       count(*)                                        AS total,
       count(*) FILTER (WHERE estado = 'respondida')   AS respondidas,
       count(*) FILTER (WHERE semaforo = 'vencida')    AS vencidas,
       count(*) FILTER (WHERE semaforo = 'por_vencer') AS por_vencer
  FROM v_pqrs_estado GROUP BY dependencia_nombre ORDER BY total DESC;

-- Indicador 3: tiempo promedio de respuesta en días hábiles
CREATE OR REPLACE VIEW ind_tiempo_respuesta WITH (security_invoker = on) AS
SELECT round(avg(dias_habiles_entre(fecha_radicacion, fecha_respuesta)), 1) AS promedio_dias_habiles,
       min(dias_habiles_entre(fecha_radicacion, fecha_respuesta))           AS minimo,
       max(dias_habiles_entre(fecha_radicacion, fecha_respuesta))           AS maximo
  FROM v_pqrs_estado WHERE estado = 'respondida';

-- Indicador 4: número de PQRS vencidas (abiertas y con el plazo pasado)
CREATE OR REPLACE VIEW ind_vencidas WITH (security_invoker = on) AS
SELECT count(*) AS vencidas FROM v_pqrs_estado WHERE semaforo = 'vencida';

-- Apoyo para la Fase 5: PQRS a las que les faltan exactamente 3 días hábiles
CREATE OR REPLACE VIEW v_alertas_pendientes WITH (security_invoker = on) AS
SELECT e.radicado, e.dependencia, d.correo_notificacion, e.asunto,
       e.fecha_limite, e.dias_habiles_restantes
  FROM v_pqrs_estado e
  JOIN pqrs p         ON p.id = e.id
  JOIN dependencias d ON d.codigo = e.dependencia
 WHERE e.estado <> 'respondida'
   AND e.dias_habiles_restantes = 3
   AND p.alerta_enviada_en IS NULL;