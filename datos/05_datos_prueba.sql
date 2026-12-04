-- 05_datos_prueba.sql · 35 PQRS ficticias (noviembre-diciembre 2026)
-- Nombres, documentos y correos INVENTADOS (Ley 1581 de 2012).
-- La fecha límite NO se escribe a mano: la calcula sumar_dias_habiles().

WITH datos (n, fecha, tipo, dependencia, asunto, nombre, documento, correo, telefono,
            canal, estado, fecha_respuesta) AS (
  VALUES
  (1, DATE '2026-11-03', 'peticion', 'hacienda', 'Paz y salvo del impuesto predial', 'María Cárdenas', '1000102947', 'maria.cardenas@correo.test', '3000000001', 'correo', 'respondida', DATE '2026-11-20'),
  (2, '2026-11-03', 'queja', 'obras', 'Hueco en la calle 5 frente al colegio', 'Carlos Ortiz', '1000205894', 'carlos.ortiz@correo.test', '3000000002', 'formulario', 'en_tramite', NULL),
  (3, '2026-11-04', 'solicitud_informacion', 'educacion', 'Cupos en colegios públicos para 2027', 'Luisa Medina', '1000308841', 'luisa.medina@correo.test', '3000000003', 'correo', 'en_tramite', NULL),
  (4, '2026-11-05', 'denuncia', 'gobierno', 'Ruido nocturno en establecimiento', NULL, NULL, NULL, NULL, 'formulario', 'radicada', NULL),
  (5, '2026-11-06', 'consulta', 'movilidad', 'Requisitos para permiso de cargue', 'Hernán Ríos', '1000514735', 'hernan.rios@correo.test', '3000000005', 'ventanilla', 'radicada', NULL),
  (6, '2026-11-06', 'reclamo', 'hacienda', 'Cobro doble del impuesto de industria y comercio', 'Andrés Salazar', '1000617682', 'andres.salazar@correo.test', '3000000006', 'correo', 'respondida', '2026-12-01'),
  (7, '2026-11-09', 'peticion', 'salud', 'Afiliación al régimen subsidiado', 'Rosa Valencia', '1000720629', 'rosa.valencia@correo.test', '3000000007', 'formulario', 'respondida', '2026-12-01'),
  (8, '2026-11-09', 'sugerencia', 'movilidad', 'Semáforo peatonal en la carrera 8 con calle 12', 'Jorge Patiño', '1000823576', 'jorge.patino@correo.test', '3000000008', 'formulario', 'en_tramite', NULL),
  (9, '2026-11-10', 'queja', 'salud', 'Demora en la entrega de medicamentos en el puesto de salud', 'Gloria Benítez', '1000926523', 'gloria.benitez@correo.test', '3000000009', 'correo', 'en_tramite', NULL),
  (10, '2026-11-10', 'solicitud_informacion', 'hacienda', 'Estado de cuenta del impuesto vehicular', 'Diego Lozano', '1001029470', 'diego.lozano@correo.test', '3000000010', 'correo', 'respondida', '2026-11-27'),
  (11, '2026-11-11', 'denuncia', 'obras', 'Construcción sin licencia en lote del barrio El Prado', NULL, NULL, NULL, NULL, 'formulario', 'en_tramite', NULL),
  (12, '2026-11-11', 'peticion', 'educacion', 'Transporte escolar para la vereda La Esperanza', 'Patricia Gómez', '1001235364', 'patricia.gomez@correo.test', '3000000012', 'ventanilla', 'respondida', '2026-12-01'),
  (13, '2026-11-12', 'peticion', 'salud', 'Jornada de vacunación en el barrio San José', 'Martha Quintero', '1001338311', 'martha.quintero@correo.test', '3000000013', 'formulario', 'en_tramite', NULL),
  (14, '2026-11-12', 'reclamo', 'movilidad', 'Comparendo impuesto a un vehículo ya vendido', 'Felipe Arango', '1001441258', 'felipe.arango@correo.test', '3000000014', 'correo', 'respondida', '2026-11-30'),
  (15, '2026-11-13', 'queja', 'obras', 'Alumbrado público dañado en el parque principal', 'Sandra Mejía', '1001544205', 'sandra.mejia@correo.test', '3000000015', 'formulario', 'en_tramite', NULL),
  (16, '2026-11-13', 'consulta', 'hacienda', 'Beneficios tributarios para pequeños comercios', 'Ricardo Torres', '1001647152', 'ricardo.torres@correo.test', '3000000016', 'correo', 'radicada', NULL),
  (17, '2026-11-17', 'solicitud_informacion', 'gobierno', 'Requisitos para permiso de evento público', 'Natalia Rojas', '1001750099', 'natalia.rojas@correo.test', '3000000017', 'correo', 'respondida', '2026-11-27'),
  (18, '2026-11-17', 'queja', 'salud', 'Mala atención en urgencias del hospital local', 'Óscar Herrera', '1001853046', 'oscar.herrera@correo.test', '3000000018', 'ventanilla', 'en_tramite', NULL),
  (19, '2026-11-18', 'solicitud_informacion', 'salud', 'Horarios de atención de la Secretaría de Salud', 'Camila Vargas', '1001955993', 'camila.vargas@correo.test', '3000000019', 'correo', 'en_tramite', NULL),
  (20, '2026-11-18', 'peticion', 'movilidad', 'Reductor de velocidad frente a la escuela', 'Luis Fernando Castro', '1002058940', 'luis.castro@correo.test', '3000000020', 'formulario', 'radicada', NULL),
  (21, '2026-11-19', 'denuncia', 'salud', 'Venta de medicamentos vencidos en una droguería', NULL, NULL, NULL, NULL, 'formulario', 'en_tramite', NULL),
  (22, '2026-11-19', 'sugerencia', 'educacion', 'Ampliar el horario de la biblioteca municipal', 'Valentina Ruiz', '1002264834', 'valentina.ruiz@correo.test', '3000000022', 'formulario', 'respondida', '2026-11-25'),
  (23, '2026-11-20', 'reclamo', 'obras', 'Escombros abandonados después de obra de alcantarillado', 'Mauricio León', '1002367781', 'mauricio.leon@correo.test', '3000000023', 'correo', 'en_tramite', NULL),
  (24, '2026-11-20', 'peticion', 'gobierno', 'Certificado de residencia', 'Adriana Muñoz', '1002470728', 'adriana.munoz@correo.test', '3000000024', 'ventanilla', 'respondida', '2026-11-24'),
  (25, '2026-11-23', 'queja', 'movilidad', 'Agentes de tránsito ausentes en hora pico', 'Julián Ospina', '1002573675', 'julian.ospina@correo.test', '3000000025', 'redes_sociales', 'radicada', NULL),
  (26, '2026-11-23', 'solicitud_informacion', 'obras', 'Cronograma de pavimentación del barrio Los Pinos', 'Diana Cardona', '1002676622', 'diana.cardona@correo.test', '3000000026', 'correo', 'en_tramite', NULL),
  (27, '2026-11-24', 'peticion', 'educacion', 'Beca para estudiantes de grado once', 'Sebastián Mora', '1002779569', 'sebastian.mora@correo.test', '3000000027', 'formulario', 'radicada', NULL),
  (28, '2026-11-24', 'consulta', 'gobierno', 'Procedimiento para conformar una junta de acción comunal', 'Teresa Londoño', '1002882516', 'teresa.londono@correo.test', '3000000028', 'correo', 'radicada', NULL),
  (29, '2026-11-25', 'queja', 'hacienda', 'Funcionario no atendió en la ventanilla de impuestos', 'Alberto Rincón', '1002985463', 'alberto.rincon@correo.test', '3000000029', 'ventanilla', 'en_tramite', NULL),
  (30, '2026-11-26', 'reclamo', 'salud', 'Cobro indebido en consulta del puesto de salud', 'Liliana Pardo', '1003088410', 'liliana.pardo@correo.test', '3000000030', 'correo', 'radicada', NULL),
  (31, '2026-11-27', 'peticion', 'obras', 'Poda de árboles que tapan el alumbrado', 'Esteban Giraldo', '1003191357', 'esteban.giraldo@correo.test', '3000000031', 'formulario', 'radicada', NULL),
  (32, '2026-11-27', 'denuncia', 'movilidad', 'Mototaxismo frente a la terminal de transporte', NULL, NULL, NULL, NULL, 'redes_sociales', 'radicada', NULL),
  (33, '2026-11-30', 'sugerencia', 'salud', 'Citas en línea para el puesto de salud', 'Paola Cifuentes', '1003397251', 'paola.cifuentes@correo.test', '3000000033', 'formulario', 'radicada', NULL),
  (34, '2026-11-30', 'solicitud_informacion', 'hacienda', 'Fechas de pago del impuesto predial 2027', 'Germán Duque', '1003500198', 'german.duque@correo.test', '3000000034', 'correo', 'radicada', NULL),
  (35, '2026-12-01', 'peticion', 'educacion', 'Arreglo del techo de la escuela rural El Carmen', 'Carolina Bermúdez', '1003603145', 'carolina.bermudez@correo.test', '3000000035', 'formulario', 'radicada', NULL)
),
-- 1) Ciudadanos: las denuncias anónimas no crean fila
nuevos_ciudadanos AS (
  INSERT INTO ciudadanos (nombre, documento, correo, telefono)
  SELECT nombre, documento, correo, telefono FROM datos WHERE nombre IS NOT NULL
  RETURNING id, correo
),
-- 2) PQRS con la fecha límite calculada en días hábiles
nuevas_pqrs AS (
  INSERT INTO pqrs (radicado, fecha_radicacion, canal, tipo, dependencia, asunto, texto, anonima,
                    ciudadano_id, fecha_limite, estado, fecha_respuesta, respuesta_texto, funcionario)
  SELECT format('PQRS-2026-%s', lpad(d.n::text, 4, '0')),
         (d.fecha + time '09:00') AT TIME ZONE 'America/Bogota',
         d.canal, d.tipo, d.dependencia, d.asunto,
         'Ciudadano(a) solicita atención: ' || d.asunto || '.',
         d.nombre IS NULL,
         c.id,
         sumar_dias_habiles(d.fecha, t.plazo_dias_habiles),
         d.estado,
         (d.fecha_respuesta + time '16:00') AT TIME ZONE 'America/Bogota',
         CASE WHEN d.estado = 'respondida' THEN 'Respuesta de fondo enviada al ciudadano por la dependencia.' END,
         CASE WHEN d.estado = 'respondida' THEN 'Funcionario de ' || dep.nombre END
    FROM datos d
    JOIN tipos_pqrs   t   ON t.codigo   = d.tipo
    JOIN dependencias dep ON dep.codigo = d.dependencia
    LEFT JOIN nuevos_ciudadanos c ON c.correo = d.correo
  RETURNING id, fecha_radicacion, estado, fecha_respuesta, funcionario
)
-- 3) Historial: evento de radicación y, si aplica, de respuesta
INSERT INTO pqrs_eventos (pqrs_id, fecha, evento, detalle, actor)
SELECT id, fecha_radicacion, 'radicada', 'Carga de datos de prueba', 'seed' FROM nuevas_pqrs
UNION ALL
SELECT id, fecha_respuesta, 'respondida', 'Respuesta registrada', funcionario
  FROM nuevas_pqrs WHERE estado = 'respondida';

-- 4) El consecutivo sigue en 36 para las PQRS nuevas
INSERT INTO consecutivos (anio, ultimo) VALUES (2026, 35)
ON CONFLICT (anio) DO UPDATE SET ultimo = GREATEST(consecutivos.ultimo, 35);
