-- Migration: 008 — Fix soft-delete columns (Dev schema drift)
-- Dev DB was created manually with is_deleted BOOLEAN.
-- Migration 003 (canonical) defines: deleted_at TIMESTAMPTZ, deleted_by UUID, deletion_reason TEXT.
-- This migration aligns the 8 affected tables with the canonical schema.
-- All tables are empty so no data is lost.
-- ============================================================

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE clients DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE appointments DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE packages
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE packages DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE vouchers DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE receipts
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE receipts DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE treatments
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE treatments DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE invoices DROP COLUMN IF EXISTS is_deleted;

ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMPTZ DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS deleted_by      UUID        REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deletion_reason TEXT;
ALTER TABLE expenses DROP COLUMN IF EXISTS is_deleted;
