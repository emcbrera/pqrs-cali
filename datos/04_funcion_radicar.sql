-- 04_funcion_radicar.sql · Consecutivo y radicación de PQRS

-- Siguiente radicado del año: PQRS-2026-0001, PQRS-2026-0002...
-- El UPDATE ... RETURNING bloquea la fila: si llegan dos PQRS al mismo
-- tiempo, no se repite el número.
CREATE OR REPLACE FUNCTION siguiente_radicado(p_anio INT DEFAULT NULL) RETURNS TEXT
LANGUAGE plpgsql AS $$
DECLARE
    v_anio INT := COALESCE(p_anio, EXTRACT(YEAR FROM hoy_colombia())::int);
    v_num  INT;
BEGIN
    INSERT INTO consecutivos (anio, ultimo) VALUES (v_anio, 0)
    ON CONFLICT (anio) DO NOTHING;

    UPDATE consecutivos SET ultimo = ultimo + 1
     WHERE anio = v_anio
    RETURNING ultimo INTO v_num;

    RETURN format('PQRS-%s-%s', v_anio, lpad(v_num::text, 4, '0'));
END;
$$;

-- Punto único de entrada para radicar (lo usan n8n y el MCP)
CREATE OR REPLACE FUNCTION radicar_pqrs(
    p_tipo              TEXT,
    p_dependencia       TEXT,
    p_asunto            TEXT,
    p_texto             TEXT,
    p_canal             TEXT,
    p_anonima           BOOLEAN DEFAULT FALSE,
    p_nombre            TEXT    DEFAULT NULL,
    p_documento         TEXT    DEFAULT NULL,
    p_correo            TEXT    DEFAULT NULL,
    p_telefono          TEXT    DEFAULT NULL,
    p_requiere_revision BOOLEAN DEFAULT FALSE,
    p_actor             TEXT    DEFAULT 'n8n'
)
RETURNS TABLE (radicado TEXT, fecha_radicacion TIMESTAMPTZ, tipo TEXT, dependencia TEXT,
               plazo_dias_habiles INT, fecha_limite DATE, anonima BOOLEAN)
LANGUAGE plpgsql AS $$
DECLARE
    v_plazo     INT;
    v_ciudadano BIGINT;
    v_radicado  TEXT;
    v_limite    DATE;
    v_id        BIGINT;
    v_ahora     TIMESTAMPTZ := now();
BEGIN
    -- Validaciones con mensajes claros (n8n se los devuelve al ciudadano)
    SELECT t.plazo_dias_habiles INTO v_plazo FROM tipos_pqrs t WHERE t.codigo = p_tipo;
    IF v_plazo IS NULL THEN
        RAISE EXCEPTION 'Tipo de PQRS no válido: %', p_tipo;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM dependencias d WHERE d.codigo = p_dependencia) THEN
        RAISE EXCEPTION 'Dependencia no válida: %', p_dependencia;
    END IF;
    IF p_anonima AND p_tipo <> 'denuncia' THEN
        RAISE EXCEPTION 'Solo las denuncias pueden presentarse de forma anónima';
    END IF;
    IF NOT p_anonima AND (coalesce(trim(p_nombre), '') = ''
        OR (coalesce(trim(p_correo), '') = '' AND coalesce(trim(p_documento), '') = '')) THEN
        RAISE EXCEPTION 'Falta el nombre y un correo o documento del ciudadano';
    END IF;
    IF coalesce(trim(p_correo), '') <> '' AND p_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RAISE EXCEPTION 'El correo no tiene un formato válido: %', p_correo;
    END IF;

    -- Datos personales SOLO si no es anónima (si es anónima se descartan aunque lleguen)
    IF NOT p_anonima THEN
        INSERT INTO ciudadanos (nombre, documento, correo, telefono)
        VALUES (trim(p_nombre), nullif(trim(p_documento), ''),
                nullif(lower(trim(p_correo)), ''), nullif(trim(p_telefono), ''))
        RETURNING id INTO v_ciudadano;
    END IF;

    v_radicado := siguiente_radicado();
    v_limite   := sumar_dias_habiles(hoy_colombia(), v_plazo);

    INSERT INTO pqrs (radicado, fecha_radicacion, canal, tipo, dependencia, asunto, texto,
                      anonima, ciudadano_id, fecha_limite, requiere_revision)
    VALUES (v_radicado, v_ahora, p_canal, p_tipo, p_dependencia, trim(p_asunto), trim(p_texto),
            p_anonima, v_ciudadano, v_limite, p_requiere_revision)
    RETURNING id INTO v_id;

    INSERT INTO pqrs_eventos (pqrs_id, evento, detalle, actor)
    VALUES (v_id, 'radicada', format('Canal: %s. Plazo: %s días hábiles', p_canal, v_plazo), p_actor);

    RETURN QUERY SELECT v_radicado, v_ahora, p_tipo, p_dependencia, v_plazo, v_limite, p_anonima;
END;
$$;