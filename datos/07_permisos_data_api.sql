-- 07_permisos_data_api.sql · Acceso por Data API solo para el servidor MCP (service_role)

-- 1) Quitar cualquier acceso a los roles públicos
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;

-- 2) Dar al servidor MCP solo lo que necesita
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 3) Asegurar Row Level Security en todas las tablas
--    (service_role la salta; anon y authenticated quedan bloqueados)
ALTER TABLE dependencias    ENABLE ROW LEVEL SECURITY;
ALTER TABLE tipos_pqrs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE festivos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ciudadanos      ENABLE ROW LEVEL SECURITY;
ALTER TABLE consecutivos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE pqrs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE pqrs_eventos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE bitacora_agente ENABLE ROW LEVEL SECURITY;