-- Treatments module: align payment values, allow archive/restore, audit, preload types
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_payment_method_check;
ALTER TABLE treatments ADD CONSTRAINT treatments_payment_method_check
  CHECK (payment_method IN ('cash','credit','bit','paybox','transfer','voucher','package','pending'));

-- Without these an owner cannot see, and so cannot archive or restore, an archived row
DROP POLICY IF EXISTS "owner: select archived" ON treatments;
CREATE POLICY "owner: select archived" ON treatments FOR SELECT
  USING (is_owner() AND deleted_at IS NOT NULL);
DROP POLICY IF EXISTS "owner: update archived" ON treatments;
CREATE POLICY "owner: update archived" ON treatments FOR UPDATE
  USING (is_owner() AND deleted_at IS NOT NULL) WITH CHECK (is_staff());

CREATE UNIQUE INDEX IF NOT EXISTS treatment_types_name_key ON treatment_types (btrim(name));

-- Same function as before, falling back to the logged-in user
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (performed_by, medium, is_agent, change_summary,
                         table_name, record_id, operation, data_before, data_after)
  VALUES (
    COALESCE(NULLIF(current_setting('app.user_id', true), '')::UUID, auth.uid()),
    COALESCE(NULLIF(current_setting('app.medium', true), ''), 'system'),
    COALESCE(NULLIF(current_setting('app.is_agent', true), ''), 'false')::BOOLEAN,
    TG_OP || ' on ' || TG_TABLE_NAME, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id), TG_OP,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- an audit failure never blocks the action
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_treatments_audit ON treatments;
CREATE TRIGGER trg_treatments_audit AFTER INSERT OR UPDATE OR DELETE ON treatments
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

INSERT INTO treatment_types (name, duration_minutes, default_price)
SELECT * FROM (VALUES
  ('עיסוי (60 דק'')', 60, 280),
  ('עיסוי עם אבנים חמות (75 דק'')', 75, 320),
  ('עיסוי עם אבנים חמות (90 דק'')', 90, 350),
  ('עיסוי קצר (50 דק'')', 50, 250),
  ('שיאצו (60 דק'')', 60, 280),
  ('שיאצו (75 דק'')', 75, 320)
) AS seed(name, duration_minutes, default_price)
WHERE NOT EXISTS (SELECT 1 FROM treatment_types);
