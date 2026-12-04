-- Migration: 006 — Indexes
-- Project: CRM-4-Rinat
-- ============================================================

-- ── clients ─────────────────────────────────────────────────
-- Fuzzy search על שם + סינון Soft Delete
CREATE INDEX idx_clients_name_trgm
  ON clients USING GIN ((first_name || ' ' || last_name) gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_clients_phone
  ON clients (phone)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_clients_email
  ON clients (email)
  WHERE deleted_at IS NULL;

-- ── treatments ──────────────────────────────────────────────
CREATE INDEX idx_treatments_client
  ON treatments (client_id, treatment_date DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_treatments_date
  ON treatments (treatment_date DESC)
  WHERE deleted_at IS NULL;

-- ── appointments ────────────────────────────────────────────
CREATE INDEX idx_appointments_date
  ON appointments (appointment_date)
  WHERE deleted_at IS NULL AND status = 'scheduled';

CREATE INDEX idx_appointments_client
  ON appointments (client_id)
  WHERE deleted_at IS NULL;

-- ── vouchers ────────────────────────────────────────────────
CREATE INDEX idx_vouchers_client
  ON vouchers (client_id)
  WHERE deleted_at IS NULL AND status = 'active';

CREATE INDEX idx_vouchers_number
  ON vouchers (voucher_number);

CREATE INDEX idx_vouchers_expiry
  ON vouchers (valid_until)
  WHERE deleted_at IS NULL AND status = 'active';

-- ── packages ────────────────────────────────────────────────
CREATE INDEX idx_packages_client
  ON packages (client_id)
  WHERE deleted_at IS NULL;

-- ── audit_log ────────────────────────────────────────────────
CREATE INDEX idx_audit_log_record
  ON audit_log (table_name, record_id, created_at DESC);

CREATE INDEX idx_audit_log_user
  ON audit_log (performed_by, created_at DESC);

-- ── questionnaire_tokens ─────────────────────────────────────
CREATE INDEX idx_qtoken_client
  ON questionnaire_tokens (client_id)
  WHERE used_at IS NULL AND expires_at > now();

-- ── package_sessions ─────────────────────────────────────────
CREATE INDEX idx_pkg_sessions_package
  ON package_sessions (package_id, session_number);
