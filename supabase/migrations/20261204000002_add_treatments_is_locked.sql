-- Migration: 009 — Add is_locked to treatments
-- Locks financial fields (price, payment_method) after receipt is issued.
-- See CLAUDE.md: "שדות price ו-payment_method בטבלת treatments נעולים לאחר הפקת קבלה"
-- ============================================================

ALTER TABLE treatments
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;
