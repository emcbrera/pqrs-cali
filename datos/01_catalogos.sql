-- 01_catalogos.sql · Catálogos del sistema de PQRS

CREATE TABLE dependencias (
    codigo              TEXT PRIMARY KEY,
    nombre              TEXT NOT NULL UNIQUE,
    correo_notificacion TEXT NOT NULL
);

CREATE TABLE tipos_pqrs (
    codigo              TEXT PRIMARY KEY,
    nombre              TEXT NOT NULL UNIQUE,
    plazo_dias_habiles  INT  NOT NULL CHECK (plazo_dias_habiles > 0)
);

CREATE TABLE festivos (
    fecha   DATE PRIMARY KEY,
    nombre  TEXT NOT NULL
);

INSERT INTO dependencias (codigo, nombre, correo_notificacion) VALUES
  ('hacienda',  'Hacienda',  'hacienda@villaesperanza.test'),
  ('obras',     'Obras',     'obras@villaesperanza.test'),
  ('salud',     'Salud',     'salud@villaesperanza.test'),
  ('educacion', 'Educación', 'educacion@villaesperanza.test'),
  ('gobierno',  'Gobierno',  'gobierno@villaesperanza.test'),
  ('movilidad', 'Movilidad', 'movilidad@villaesperanza.test');

-- Plazos según la Ley 1755 de 2015, art. 14 (enunciado del caso)
INSERT INTO tipos_pqrs (codigo, nombre, plazo_dias_habiles) VALUES
  ('peticion',              'Petición',                 15),
  ('queja',                 'Queja',                    15),
  ('reclamo',               'Reclamo',                  15),
  ('sugerencia',            'Sugerencia',               15),
  ('denuncia',              'Denuncia',                 15),
  ('solicitud_informacion', 'Solicitud de información', 10),
  ('consulta',              'Consulta',                 30);

-- Festivos de Colombia 2026-2027, ya trasladados al lunes (Ley Emiliani)
-- Incluye la Virgen de Chiquinquirá (Ley 2578 de 2026)
INSERT INTO festivos (fecha, nombre) VALUES
  ('2026-01-01','Año Nuevo'), ('2026-01-12','Reyes Magos'), ('2026-03-23','San José'),
  ('2026-04-02','Jueves Santo'), ('2026-04-03','Viernes Santo'), ('2026-05-01','Día del Trabajo'),
  ('2026-05-18','Ascensión'), ('2026-06-08','Corpus Christi'), ('2026-06-15','Sagrado Corazón'),
  ('2026-06-29','San Pedro y San Pablo'), ('2026-07-13','Virgen de Chiquinquirá'),
  ('2026-07-20','Independencia'), ('2026-08-07','Batalla de Boyacá'), ('2026-08-17','La Asunción'),
  ('2026-10-12','Día de la Raza'), ('2026-11-02','Todos los Santos'),
  ('2026-11-16','Independencia de Cartagena'), ('2026-12-08','Inmaculada Concepción'),
  ('2026-12-25','Navidad'),
  ('2027-01-01','Año Nuevo'), ('2027-01-11','Reyes Magos'), ('2027-03-22','San José'),
  ('2027-03-25','Jueves Santo'), ('2027-03-26','Viernes Santo'), ('2027-05-01','Día del Trabajo'),
  ('2027-05-10','Ascensión'), ('2027-05-31','Corpus Christi'), ('2027-06-07','Sagrado Corazón'),
  ('2027-07-05','San Pedro y San Pablo'), ('2027-07-12','Virgen de Chiquinquirá'),
  ('2027-07-20','Independencia'), ('2027-08-07','Batalla de Boyacá'), ('2027-08-16','La Asunción'),
  ('2027-10-18','Día de la Raza'), ('2027-11-01','Todos los Santos'),
  ('2027-11-15','Independencia de Cartagena'), ('2027-12-08','Inmaculada Concepción'),
  ('2027-12-25','Navidad');