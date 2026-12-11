-- 03_funciones_dias_habiles.sql · Regla de días hábiles (Colombia)

-- Fecha de hoy en Colombia (Supabase trabaja en UTC)
CREATE OR REPLACE FUNCTION hoy_colombia() RETURNS DATE
LANGUAGE sql STABLE AS $$
    SELECT (now() AT TIME ZONE 'America/Bogota')::date;
$$;

-- ¿Es día hábil? Lunes a viernes y que no sea festivo
CREATE OR REPLACE FUNCTION es_dia_habil(p_fecha DATE) RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
    SELECT EXTRACT(ISODOW FROM p_fecha) < 6
       AND NOT EXISTS (SELECT 1 FROM festivos f WHERE f.fecha = p_fecha);
$$;

-- Suma N días hábiles. El día de la radicación NO cuenta:
-- se empieza a contar desde el día hábil siguiente.
CREATE OR REPLACE FUNCTION sumar_dias_habiles(p_desde DATE, p_dias INT) RETURNS DATE
LANGUAGE plpgsql STABLE AS $$
DECLARE
    v_fecha  DATE := p_desde;
    v_cuenta INT  := 0;
BEGIN
    IF p_dias IS NULL OR p_dias < 0 THEN
        RAISE EXCEPTION 'p_dias debe ser un entero mayor o igual a 0';
    END IF;
    WHILE v_cuenta < p_dias LOOP
        v_fecha := v_fecha + 1;
        IF es_dia_habil(v_fecha) THEN
            v_cuenta := v_cuenta + 1;
        END IF;
    END LOOP;
    RETURN v_fecha;
END;
$$;

-- Días hábiles que faltan para la fecha límite:
--   3 = faltan 3 (momento de la alerta) · 0 = vence hoy · -2 = vencida hace 2
CREATE OR REPLACE FUNCTION dias_habiles_restantes(p_limite DATE, p_hoy DATE DEFAULT NULL) RETURNS INT
LANGUAGE sql STABLE AS $$
    WITH h AS (SELECT COALESCE(p_hoy, hoy_colombia()) AS hoy)
    SELECT CASE
        WHEN p_limite >= h.hoy THEN
            (SELECT count(*)::int FROM generate_series(h.hoy + 1, p_limite, interval '1 day') d
              WHERE es_dia_habil(d::date))
        ELSE
            -GREATEST(1, (SELECT count(*)::int FROM generate_series(p_limite + 1, h.hoy, interval '1 day') d
               WHERE es_dia_habil(d::date)))
    END
    FROM h;
$$;

-- Días hábiles entre dos fechas (para el tiempo promedio de respuesta)
CREATE OR REPLACE FUNCTION dias_habiles_entre(p_desde DATE, p_hasta DATE) RETURNS INT
LANGUAGE sql STABLE AS $$
    SELECT count(*)::int
      FROM generate_series(p_desde + 1, p_hasta, interval '1 day') d
     WHERE es_dia_habil(d::date);
$$;