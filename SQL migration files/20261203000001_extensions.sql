-- Migration: 001 — Extensions
-- Project: CRM-4-Rinat
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- fuzzy search על שמות לקוחות
