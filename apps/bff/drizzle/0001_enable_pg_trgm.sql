-- Habilita a busca por trechos de texto com índices GIN (ILIKE '%texto%').
-- Disponível por padrão no Postgres oficial e nos provedores gerenciados (RDS, Neon, Supabase).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
