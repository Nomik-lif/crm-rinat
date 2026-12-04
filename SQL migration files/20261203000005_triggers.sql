-- Migration: 005 — Triggers
-- Project: CRM-4-Rinat
-- ============================================================

-- ── Macro: יצירת trigger עבור updated_at ───────────────────
CREATE OR REPLACE FUNCTION _create_updated_at_trigger(tbl TEXT)
RETURNS VOID AS $$
BEGIN
  EXECUTE format(
    'CREATE TRIGGER trg_%I_updated_at
     BEFORE UPDATE ON %I
     FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
    tbl, tbl
  );
END;
$$ LANGUAGE plpgsql;

SELECT _create_updated_at_trigger(t) FROM unnest(ARRAY[
  'users',
  'clients',
  'treatment_types',
  'treatments',
  'appointments',
  'vouchers',
  'packages',
  'receipts',
  'invoices',
  'expenses',
  'medical_questionnaire'
]) AS t;

DROP FUNCTION _create_updated_at_trigger(TEXT);

-- ── Audit Log Triggers ──────────────────────────────────────
-- מופעל על הטבלאות הראשיות (לא על audit_log עצמה)

CREATE TRIGGER trg_clients_audit
  AFTER INSERT OR UPDATE OR DELETE ON clients
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_treatments_audit
  AFTER INSERT OR UPDATE OR DELETE ON treatments
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_vouchers_audit
  AFTER INSERT OR UPDATE OR DELETE ON vouchers
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_packages_audit
  AFTER INSERT OR UPDATE OR DELETE ON packages
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_receipts_audit
  AFTER INSERT OR UPDATE OR DELETE ON receipts
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_appointments_audit
  AFTER INSERT OR UPDATE OR DELETE ON appointments
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_expenses_audit
  AFTER INSERT OR UPDATE OR DELETE ON expenses
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

CREATE TRIGGER trg_medical_questionnaire_audit
  AFTER INSERT OR UPDATE OR DELETE ON medical_questionnaire
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();
