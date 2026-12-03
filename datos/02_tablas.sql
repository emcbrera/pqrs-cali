-- 02_tablas.sql · Tablas principales del sistema de PQRS

-- Datos personales separados de la PQRS (Ley 1581 de 2012).
-- Una denuncia anónima NO crea fila aquí.
CREATE TABLE ciudadanos (
    id          BIGSERIAL PRIMARY KEY,
    nombre      TEXT NOT NULL,
    documento   TEXT,
    correo      TEXT,
    telefono    TEXT,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ciudadano_contacto CHECK (correo IS NOT NULL OR documento IS NOT NULL)
);

-- Último número de radicado usado en cada año
CREATE TABLE consecutivos (
    anio    INT PRIMARY KEY,
    ultimo  INT NOT NULL DEFAULT 0
);

CREATE TABLE pqrs (
    id                 BIGSERIAL PRIMARY KEY,
    radicado           TEXT NOT NULL UNIQUE CHECK (radicado ~ '^PQRS-[0-9]{4}-[0-9]{4,}$'),
    fecha_radicacion   TIMESTAMPTZ NOT NULL DEFAULT now(),
    canal              TEXT NOT NULL CHECK (canal IN ('formulario','correo','ventanilla','redes_sociales')),
    tipo               TEXT NOT NULL REFERENCES tipos_pqrs(codigo),
    dependencia        TEXT NOT NULL REFERENCES dependencias(codigo),
    asunto             TEXT NOT NULL CHECK (length(trim(asunto)) BETWEEN 5 AND 200),
    texto              TEXT NOT NULL CHECK (length(trim(texto)) >= 5),
    anonima            BOOLEAN NOT NULL DEFAULT FALSE,
    ciudadano_id       BIGINT REFERENCES ciudadanos(id),
    fecha_limite       DATE NOT NULL,
    estado             TEXT NOT NULL DEFAULT 'radicada'
                       CHECK (estado IN ('radicada','en_tramite','respondida')),
    requiere_revision  BOOLEAN NOT NULL DEFAULT FALSE,
    alerta_enviada_en  TIMESTAMPTZ,
    fecha_respuesta    TIMESTAMPTZ,
    respuesta_texto    TEXT,
    funcionario        TEXT,
    -- Una denuncia anónima no guarda datos de quien la presenta
    CONSTRAINT anonima_sin_ciudadano      CHECK (NOT anonima OR ciudadano_id IS NULL),
    -- Toda PQRS que no es anónima tiene ciudadano
    CONSTRAINT identificada_con_ciudadano CHECK (anonima OR ciudadano_id IS NOT NULL),
    -- Solo las denuncias pueden ser anónimas
    CONSTRAINT solo_denuncia_anonima      CHECK (NOT anonima OR tipo = 'denuncia'),
    -- Una PQRS respondida tiene fecha, texto y funcionario
    CONSTRAINT respondida_completa CHECK (
        estado <> 'respondida'
        OR (fecha_respuesta IS NOT NULL AND respuesta_texto IS NOT NULL AND funcionario IS NOT NULL))
);

CREATE INDEX pqrs_dependencia_idx  ON pqrs (dependencia);
CREATE INDEX pqrs_estado_idx       ON pqrs (estado);
CREATE INDEX pqrs_fecha_limite_idx ON pqrs (fecha_limite);

-- Historial de cada PQRS
CREATE TABLE pqrs_eventos (
    id       BIGSERIAL PRIMARY KEY,
    pqrs_id  BIGINT NOT NULL REFERENCES pqrs(id) ON DELETE CASCADE,
    fecha    TIMESTAMPTZ NOT NULL DEFAULT now(),
    evento   TEXT NOT NULL CHECK (evento IN ('radicada','clasificada','dependencia_cambiada',
                                             'en_tramite','alerta_vencimiento','respondida')),
    detalle  TEXT,
    actor    TEXT NOT NULL   -- 'n8n', 'agente', 'mcp' o el nombre del funcionario
);

-- Bitácora de decisiones del agente de IA
CREATE TABLE bitacora_agente (
    id           BIGSERIAL PRIMARY KEY,
    fecha        TIMESTAMPTZ NOT NULL DEFAULT now(),
    radicado     TEXT REFERENCES pqrs(radicado),
    entrada      TEXT NOT NULL,           -- lo que analizó, sin datos personales
    salida_json  JSONB NOT NULL,          -- respuesta estructurada del agente
    tipo         TEXT,
    dependencia  TEXT,
    confianza    NUMERIC(3,2) CHECK (confianza BETWEEN 0 AND 1),
    escalado     BOOLEAN NOT NULL DEFAULT FALSE,
    motivo       TEXT,
    modelo       TEXT
);