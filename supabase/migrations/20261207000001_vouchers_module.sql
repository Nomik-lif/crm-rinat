-- Vouchers module: one row per voucher ID (status, redemption) + voucher_versions (content history).
-- The old vouchers table was never used (0 rows on dev and production, and dev had drifted from the
-- migration files), so it is rebuilt from scratch. The guard below refuses to run if any row exists.
DO $$
BEGIN
  IF to_regclass('public.vouchers') IS NOT NULL AND EXISTS (SELECT 1 FROM vouchers) THEN
    RAISE EXCEPTION 'vouchers table has rows; refusing to rebuild it';
  END IF;
END $$;

DROP TABLE IF EXISTS voucher_versions CASCADE;
DROP TABLE IF EXISTS vouchers CASCADE;

CREATE TABLE vouchers (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  voucher_number     TEXT        NOT NULL UNIQUE,
  status             TEXT        NOT NULL DEFAULT 'new'
                       CHECK (status IN ('new','used','cancelled','duplicate')),
  duplicate_of       UUID        REFERENCES vouchers(id),
  date_ordered       DATE,
  is_compensation    BOOLEAN     NOT NULL DEFAULT false,
  used_at            TIMESTAMPTZ,
  treatment_id       UUID        REFERENCES treatments(id),
  redeemed_client_id UUID        REFERENCES clients(id),
  source             TEXT        NOT NULL DEFAULT 'crm'
                       CHECK (source IN ('crm','legacy_import','legacy_sync')),
  legacy_ref         TEXT,
  last_synced_at     TIMESTAMPTZ,
  created_by         UUID        DEFAULT auth.uid(),
  deleted_at         TIMESTAMPTZ,
  deleted_by         UUID,
  deletion_reason    TEXT
);
COMMENT ON TABLE vouchers IS 'One row per voucher ID. Content lives in voucher_versions. "Outdated" is derived, never stored.';
CREATE UNIQUE INDEX vouchers_legacy_ref_key ON vouchers (legacy_ref) WHERE legacy_ref IS NOT NULL;
CREATE INDEX idx_vouchers_status ON vouchers (status) WHERE deleted_at IS NULL;
CREATE INDEX idx_vouchers_treatment ON vouchers (treatment_id) WHERE treatment_id IS NOT NULL;

CREATE TABLE voucher_versions (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id         UUID        NOT NULL REFERENCES vouchers(id),
  version            INT         NOT NULL CHECK (version >= 1),
  receiver_name      TEXT,
  receiver_client_id UUID        REFERENCES clients(id),
  payer_name         TEXT,
  payer_client_id    UUID        REFERENCES clients(id),
  voucher_type       TEXT,
  treatment_type_id  UUID        REFERENCES treatment_types(id),
  amount             NUMERIC,
  expiry_date        DATE,
  content            TEXT,
  notes              TEXT,
  pdf_url            TEXT,
  jpg_url            TEXT,
  legacy_ref         TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by         UUID        DEFAULT auth.uid(),
  UNIQUE (voucher_id, version)
);
COMMENT ON TABLE voucher_versions IS 'Revisions of a voucher. Never edited or deleted: a change is a new version.';
CREATE INDEX idx_voucher_versions_voucher ON voucher_versions (voucher_id, version DESC);
CREATE UNIQUE INDEX voucher_versions_legacy_ref_key ON voucher_versions (legacy_ref) WHERE legacy_ref IS NOT NULL;

-- treatments.voucher_id pointed at the old table; point it at the new one
ALTER TABLE treatments ADD COLUMN IF NOT EXISTS voucher_id UUID;
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_voucher_id_fkey;
ALTER TABLE treatments ADD CONSTRAINT treatments_voucher_id_fkey FOREIGN KEY (voucher_id) REFERENCES vouchers(id);

-- Row level security
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff: select" ON vouchers FOR SELECT USING (is_staff() AND deleted_at IS NULL);
CREATE POLICY "staff: insert" ON vouchers FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "staff: update" ON vouchers FOR UPDATE USING (is_staff() AND deleted_at IS NULL) WITH CHECK (is_staff());
-- Without these an owner cannot see, and so cannot restore, an archived voucher
CREATE POLICY "owner: select archived" ON vouchers FOR SELECT USING (is_owner() AND deleted_at IS NOT NULL);
CREATE POLICY "owner: update archived" ON vouchers FOR UPDATE USING (is_owner() AND deleted_at IS NOT NULL) WITH CHECK (is_staff());

ALTER TABLE voucher_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff: select" ON voucher_versions FOR SELECT USING (is_staff());
CREATE POLICY "staff: insert" ON voucher_versions FOR INSERT WITH CHECK (is_staff());
-- no update or delete policy: versions are immutable

-- Audit and updated_at
CREATE TRIGGER trg_vouchers_updated_at BEFORE UPDATE ON vouchers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_vouchers_audit AFTER INSERT OR UPDATE OR DELETE ON vouchers FOR EACH ROW EXECUTE FUNCTION write_audit_log();
CREATE TRIGGER trg_voucher_versions_audit AFTER INSERT OR UPDATE OR DELETE ON voucher_versions FOR EACH ROW EXECUTE FUNCTION write_audit_log();

-- Next CRM number: N.401 or higher, one above the highest existing number (N.499 -> N.500 -> N.501).
-- SECURITY DEFINER so archived vouchers also count and a number is never reused.
CREATE OR REPLACE FUNCTION next_voucher_number() RETURNS TEXT AS $$
  SELECT 'N.' || (COALESCE(MAX(substring(voucher_number FROM '^N\.(\d{1,9})$')::BIGINT)
                           FILTER (WHERE substring(voucher_number FROM '^N\.(\d{1,9})$')::BIGINT >= 401), 400) + 1)::TEXT
  FROM vouchers;
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- Marks a voucher as used by a treatment, only if it is still new. Locks the row so two
-- people cannot redeem it at once. Returns whether it claimed the voucher.
CREATE OR REPLACE FUNCTION claim_voucher(p_voucher_id UUID, p_treatment_id UUID, p_client_id UUID, p_used_at TIMESTAMPTZ)
RETURNS BOOLEAN AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM vouchers
   WHERE id = p_voucher_id AND deleted_at IS NULL FOR UPDATE;
  IF v_status IS DISTINCT FROM 'new' THEN
    RETURN false;
  END IF;
  UPDATE vouchers SET status = 'used', used_at = p_used_at, treatment_id = p_treatment_id,
                      redeemed_client_id = p_client_id
   WHERE id = p_voucher_id;
  UPDATE treatments SET voucher_id = p_voucher_id WHERE id = p_treatment_id;
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;
