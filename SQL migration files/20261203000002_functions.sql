-- Migration: 002 — Functions
-- Project: CRM-4-Rinat
-- ============================================================

-- ── 1. updated_at אוטומטי ──────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── 2. Audit Log — קריאת Session Variables וכתיבה ──────────
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id  UUID;
  v_medium   TEXT;
  v_is_agent BOOLEAN;
BEGIN
  v_user_id  := NULLIF(current_setting('app.user_id',  true), '')::UUID;
  v_medium   := COALESCE(current_setting('app.medium',   true), 'system');
  v_is_agent := COALESCE(current_setting('app.is_agent', true), 'false')::BOOLEAN;

  INSERT INTO audit_log (
    performed_by, medium, is_agent,
    change_summary, table_name, record_id, operation,
    data_before, data_after
  ) VALUES (
    v_user_id,
    v_medium,
    v_is_agent,
    TG_OP || ' on ' || TG_TABLE_NAME,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- כישלון ב-audit לא חוסם את הפעולה
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
