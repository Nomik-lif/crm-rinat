-- Alternative (informal) client names, and a common "this record was imported" mark on importable tables.
--
-- Import mark, same on every importable table:
--   import_source  NULL = created in the CRM. Otherwise a short code saying where it came from
--                  (for example 'legacy_onboarding'). App rules may relax requirements for these rows.
--   imported_at    when it was imported. Set together with import_source, never alone.
--   legacy_ref     the record's key in the old system, so a re-run cannot import it twice.
-- Future importable tables (questionnaires, packages, receipts, appointments) get the same columns
-- in the migration that adds their import. treatment_types is a small dictionary and gets none.

ALTER TABLE clients
  ADD COLUMN alternative_names TEXT[]      NOT NULL DEFAULT '{}',
  ADD COLUMN import_source     TEXT,
  ADD COLUMN imported_at       TIMESTAMPTZ,
  ADD COLUMN legacy_ref        TEXT,
  ADD CONSTRAINT clients_import_mark_check
    CHECK ((import_source IS NULL) = (imported_at IS NULL) AND import_source <> '');
CREATE UNIQUE INDEX clients_legacy_ref_key ON clients (legacy_ref) WHERE legacy_ref IS NOT NULL;

ALTER TABLE treatments
  ADD COLUMN import_source TEXT,
  ADD COLUMN imported_at   TIMESTAMPTZ,
  ADD COLUMN legacy_ref    TEXT,
  ADD CONSTRAINT treatments_import_mark_check
    CHECK ((import_source IS NULL) = (imported_at IS NULL) AND import_source <> '');
CREATE UNIQUE INDEX treatments_legacy_ref_key ON treatments (legacy_ref) WHERE legacy_ref IS NOT NULL;

-- vouchers already has `source` (used by the voucher sync) and legacy_ref
ALTER TABLE vouchers
  ADD COLUMN import_source TEXT,
  ADD COLUMN imported_at   TIMESTAMPTZ,
  ADD CONSTRAINT vouchers_import_mark_check
    CHECK ((import_source IS NULL) = (imported_at IS NULL) AND import_source <> '');

-- Vouchers imported before this migration get the mark too
UPDATE vouchers SET import_source = 'legacy_onboarding', imported_at = created_at WHERE source <> 'crm';
