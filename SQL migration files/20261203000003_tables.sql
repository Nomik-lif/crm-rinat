-- Migration: 003 — Tables (יצירת כל הטבלאות)
-- Project: CRM-4-Rinat
-- הערה: FKs מעגליים בין treatments/vouchers/receipts נוספים ב-004
-- ============================================================

-- ── users ───────────────────────────────────────────────────
CREATE TABLE users (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ,
  first_name  TEXT,
  last_name   TEXT,
  phone       TEXT,
  role        TEXT        NOT NULL DEFAULT 'admin'
              CHECK (role IN ('owner', 'admin'))
);

-- ── treatment_types ─────────────────────────────────────────
CREATE TABLE treatment_types (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ,
  name             TEXT        NOT NULL,
  description      TEXT,
  default_price    INTEGER,
  duration_minutes INTEGER,
  is_active        BOOLEAN     NOT NULL DEFAULT true
);

-- ── clients ─────────────────────────────────────────────────
CREATE TABLE clients (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ,
  first_name           TEXT        NOT NULL,
  last_name            TEXT        NOT NULL,
  phone                TEXT,
  email                TEXT,
  gender               TEXT        NOT NULL DEFAULT 'female'
                       CHECK (gender IN ('female', 'male', 'other')),
  birth_daymonth       TEXT        CHECK (birth_daymonth ~ '^\d{2}/\d{2}$'),
  birth_year           SMALLINT    CHECK (birth_year BETWEEN 1900 AND 2100),
  address              TEXT,
  referral_source      TEXT,
  allow_marketing      BOOLEAN     NOT NULL DEFAULT false,
  marketing_consent_at TIMESTAMPTZ,
  marketing_revoked_at TIMESTAMPTZ,
  notes                TEXT,
  special_price        INTEGER,
  related_client_ids   UUID[],
  is_active            BOOLEAN     NOT NULL DEFAULT true,
  -- Soft Delete
  deleted_at           TIMESTAMPTZ DEFAULT NULL,
  deleted_by           UUID        REFERENCES auth.users(id),
  deletion_reason      TEXT
);

-- ── contact_form_submissions ─────────────────────────────────
CREATE TABLE contact_form_submissions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  first_name  TEXT        NOT NULL,
  last_name   TEXT        NOT NULL,
  phone       TEXT,
  email       TEXT,
  message     TEXT        NOT NULL,
  is_read     BOOLEAN     NOT NULL DEFAULT false,
  replied_at  TIMESTAMPTZ
);

-- ── audit_log ────────────────────────────────────────────────
CREATE TABLE audit_log (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  performed_by   UUID        REFERENCES auth.users(id),
  medium         TEXT,
  is_agent       BOOLEAN     NOT NULL DEFAULT false,
  change_summary TEXT        NOT NULL,
  table_name     TEXT        NOT NULL,
  record_id      UUID        NOT NULL,
  operation      TEXT        NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
  data_before    JSONB,
  data_after     JSONB
);

-- ── agent_conversations ──────────────────────────────────────
CREATE TABLE agent_conversations (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id          UUID        REFERENCES auth.users(id),
  medium           TEXT        NOT NULL,
  agent_type       TEXT        NOT NULL,
  input_text       TEXT,
  response_text    TEXT,
  action_taken     TEXT,
  action_params    JSONB,
  action_result    TEXT        CHECK (action_result IN ('confirmed','rejected','pending','error')),
  error_message    TEXT,
  idempotency_key  TEXT        UNIQUE
);

-- ── medical_questionnaire ────────────────────────────────────
CREATE TABLE medical_questionnaire (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ,
  client_id           UUID        NOT NULL REFERENCES clients(id) UNIQUE,
  general_health      TEXT,
  current_medications TEXT,
  surgeries_history   TEXT,
  chronic_conditions  TEXT,
  is_pregnant         BOOLEAN,
  pain_areas          TEXT,
  allergies           TEXT,
  treatment_reason    TEXT,
  previous_treatments TEXT,
  contraindications   TEXT,
  signature_date      DATE,
  notes               TEXT
);

-- ── questionnaire_tokens ─────────────────────────────────────
CREATE TABLE questionnaire_tokens (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  client_id  UUID        NOT NULL REFERENCES clients(id),
  token      UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ
);

-- ── appointments ─────────────────────────────────────────────
CREATE TABLE appointments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ,
  client_id         UUID        NOT NULL REFERENCES clients(id),
  treatment_type_id UUID        REFERENCES treatment_types(id),
  appointment_date  TIMESTAMPTZ NOT NULL,
  duration_minutes  INTEGER,
  status            TEXT        NOT NULL DEFAULT 'scheduled'
                    CHECK (status IN ('scheduled','completed','cancelled','no_show')),
  notes             TEXT,
  -- Soft Delete
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
);

-- ── vouchers ─────────────────────────────────────────────────
-- הערה: treatment_id (FK → treatments) נוסף ב-004
CREATE TABLE vouchers (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ,
  voucher_number    TEXT        NOT NULL UNIQUE,
  client_id         UUID        REFERENCES clients(id),
  paidby_name       TEXT,
  paidby_phone      TEXT,
  treatment_type_id UUID        REFERENCES treatment_types(id),
  amount_paid       INTEGER,
  valid_until       DATE,
  status            TEXT        NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','used','expired','cancelled')),
  used_at           TIMESTAMPTZ,
  redeemed_by       UUID        REFERENCES auth.users(id),
  -- treatment_id נוסף ב-004
  is_compensation   BOOLEAN     NOT NULL DEFAULT false,
  scheduled_send    TIMESTAMPTZ,
  notes             TEXT,
  -- Soft Delete
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
);

-- ── packages ─────────────────────────────────────────────────
CREATE TABLE packages (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ,
  client_id         UUID        NOT NULL REFERENCES clients(id),
  treatment_type_id UUID        REFERENCES treatment_types(id),
  sessions_total    INTEGER     NOT NULL,
  sessions_used     INTEGER     NOT NULL DEFAULT 0,
  amount_paid       INTEGER,
  purchase_date     DATE,
  valid_until       DATE,
  notes             TEXT,
  -- Soft Delete
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
);

-- ── receipts ─────────────────────────────────────────────────
-- הערה: treatment_id (FK → treatments) נוסף ב-004
CREATE TABLE receipts (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ,
  client_id       UUID        NOT NULL REFERENCES clients(id),
  receipt_number  TEXT        NOT NULL UNIQUE,
  receipt_date    DATE        NOT NULL,
  amount          INTEGER     NOT NULL,
  payment_method  TEXT        CHECK (payment_method IN
                    ('מזומן','אשראי','ביט','פייבוקס','העברה','שובר','חבילה')),
  -- treatment_id נוסף ב-004
  notes           TEXT,
  file_url        TEXT,
  -- Soft Delete
  deleted_at      TIMESTAMPTZ DEFAULT NULL,
  deleted_by      UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);

-- ── treatments ───────────────────────────────────────────────
-- הערה: voucher_id, package_id, receipt_id (FKs) נוספים ב-004
CREATE TABLE treatments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_date    TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ,
  client_id         UUID        NOT NULL REFERENCES clients(id),
  treatment_type_id UUID        REFERENCES treatment_types(id),
  duration_minutes  INTEGER,
  price             INTEGER,
  payer_client_id   UUID        REFERENCES clients(id),
  payer_name        TEXT,
  payment_method    TEXT        CHECK (payment_method IN
                      ('מזומן','אשראי','ביט','פייבוקס','העברה','שובר','חבילה','ממתין')),
  -- voucher_id, package_id, receipt_id נוספים ב-004
  is_locked         BOOLEAN     NOT NULL DEFAULT false,
  summary           TEXT,
  notes             TEXT,
  -- Soft Delete
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
);

-- ── package_sessions ─────────────────────────────────────────
CREATE TABLE package_sessions (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  package_id     UUID        NOT NULL REFERENCES packages(id),
  treatment_id   UUID        REFERENCES treatments(id),
  session_number INTEGER     NOT NULL,
  performed_by   UUID        REFERENCES auth.users(id),
  notes          TEXT
);

-- ── expenses ─────────────────────────────────────────────────
CREATE TABLE expenses (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ,
  expense_date    DATE        NOT NULL,
  amount          INTEGER     NOT NULL,
  category        TEXT,
  vendor          TEXT,
  receipt_num     TEXT,
  description     TEXT,
  file_url        TEXT,
  -- Soft Delete
  deleted_at      TIMESTAMPTZ DEFAULT NULL,
  deleted_by      UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);

-- ── invoices ─────────────────────────────────────────────────
-- (Roadmap 2027 — נוצר כ-stub ריק)
CREATE TABLE invoices (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ,
  client_id       UUID        NOT NULL REFERENCES clients(id),
  invoice_number  TEXT        NOT NULL UNIQUE,
  invoice_date    DATE        NOT NULL,
  amount          INTEGER     NOT NULL,
  vat_amount      INTEGER,
  total_amount    INTEGER,
  notes           TEXT,
  file_url        TEXT,
  -- Soft Delete
  deleted_at      TIMESTAMPTZ DEFAULT NULL,
  deleted_by      UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);
