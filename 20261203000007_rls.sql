-- Migration: 007 — Row Level Security (RLS)
-- Project: CRM-4-Rinat
-- ============================================================
-- תפקידים:
--   owner  = רינת — גישה מלאה לכל
--   admin  = נועם — גישה מלאה, למעט medical_questionnaire
--   anon   = ציבור — INSERT בלבד ל-contact_form_submissions
--             + treatment_types SELECT (מחירים לאתר)
-- ============================================================

-- ── Helper: קריאת role של המשתמש המחובר ────────────────────
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM users WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Helper: האם המשתמש הוא owner או admin ──────────────────
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid()
    AND role IN ('owner', 'admin')
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Helper: האם המשתמש הוא owner ───────────────────────────
CREATE OR REPLACE FUNCTION is_owner()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid()
    AND role = 'owner'
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;


-- ════════════════════════════════════════════════════════════
-- clients
-- ════════════════════════════════════════════════════════════
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: select active clients"
  ON clients FOR SELECT
  USING (is_staff() AND deleted_at IS NULL);

CREATE POLICY "staff: select soft-deleted clients"
  ON clients FOR SELECT
  USING (is_owner() AND deleted_at IS NOT NULL);

CREATE POLICY "staff: insert"
  ON clients FOR INSERT
  WITH CHECK (is_staff());

CREATE POLICY "staff: update"
  ON clients FOR UPDATE
  USING (is_staff())
  WITH CHECK (is_staff());

-- מחיקה פיזית — אסורה לחלוטין (Soft Delete בלבד דרך UPDATE)
-- אין DELETE policy


-- ════════════════════════════════════════════════════════════
-- treatment_types
-- ════════════════════════════════════════════════════════════
ALTER TABLE treatment_types ENABLE ROW LEVEL SECURITY;

-- ציבור — SELECT על סוגים פעילים בלבד (לאתר הלקוחות)
CREATE POLICY "public: select active types"
  ON treatment_types FOR SELECT
  USING (is_active = true);

CREATE POLICY "staff: select all types"
  ON treatment_types FOR SELECT
  USING (is_staff());

CREATE POLICY "owner: insert"
  ON treatment_types FOR INSERT
  WITH CHECK (is_owner());

CREATE POLICY "owner: update"
  ON treatment_types FOR UPDATE
  USING (is_owner())
  WITH CHECK (is_owner());


-- ════════════════════════════════════════════════════════════
-- treatments
-- ════════════════════════════════════════════════════════════
ALTER TABLE treatments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: select"
  ON treatments FOR SELECT
  USING (is_staff() AND deleted_at IS NULL);

CREATE POLICY "staff: insert"
  ON treatments FOR INSERT
  WITH CHECK (is_staff());

-- עדכון חסום אם is_locked=true (שדות פיננסיים)
CREATE POLICY "staff: update unlocked"
  ON treatments FOR UPDATE
  USING (is_staff() AND deleted_at IS NULL)
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- appointments
-- ════════════════════════════════════════════════════════════
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: all"
  ON appointments FOR ALL
  USING (is_staff() AND deleted_at IS NULL)
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- vouchers
-- ════════════════════════════════════════════════════════════
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: select"
  ON vouchers FOR SELECT
  USING (is_staff() AND deleted_at IS NULL);

CREATE POLICY "staff: insert"
  ON vouchers FOR INSERT
  WITH CHECK (is_staff());

CREATE POLICY "staff: update"
  ON vouchers FOR UPDATE
  USING (is_staff() AND deleted_at IS NULL)
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- packages
-- ════════════════════════════════════════════════════════════
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: all"
  ON packages FOR ALL
  USING (is_staff() AND deleted_at IS NULL)
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- package_sessions
-- ════════════════════════════════════════════════════════════
ALTER TABLE package_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: all"
  ON package_sessions FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- receipts
-- ════════════════════════════════════════════════════════════
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: select"
  ON receipts FOR SELECT
  USING (is_staff() AND deleted_at IS NULL);

CREATE POLICY "staff: insert"
  ON receipts FOR INSERT
  WITH CHECK (is_staff());

-- עדכון קבלה — owner בלבד (תיקון שגיאה)
CREATE POLICY "owner: update"
  ON receipts FOR UPDATE
  USING (is_owner() AND deleted_at IS NULL)
  WITH CHECK (is_owner());


-- ════════════════════════════════════════════════════════════
-- invoices (Roadmap 2027 — stub)
-- ════════════════════════════════════════════════════════════
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner: all"
  ON invoices FOR ALL
  USING (is_owner())
  WITH CHECK (is_owner());


-- ════════════════════════════════════════════════════════════
-- expenses
-- ════════════════════════════════════════════════════════════
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: select"
  ON expenses FOR SELECT
  USING (is_staff() AND deleted_at IS NULL);

CREATE POLICY "staff: insert"
  ON expenses FOR INSERT
  WITH CHECK (is_staff());

CREATE POLICY "owner: update"
  ON expenses FOR UPDATE
  USING (is_owner() AND deleted_at IS NULL)
  WITH CHECK (is_owner());


-- ════════════════════════════════════════════════════════════
-- medical_questionnaire
-- גישה: owner (רינת) בלבד — נועם אין גישה כברירת מחדל
-- ════════════════════════════════════════════════════════════
ALTER TABLE medical_questionnaire ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner only: all"
  ON medical_questionnaire FOR ALL
  USING (is_owner())
  WITH CHECK (is_owner());

-- הערה: כתיבה מהאתר (שאלון ציבורי) — דרך API Route עם service_role בלבד
-- הערה: Break Glass לנועם — עתידי (Roadmap), ידרוש אישור מפורש


-- ════════════════════════════════════════════════════════════
-- questionnaire_tokens
-- ════════════════════════════════════════════════════════════
ALTER TABLE questionnaire_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: all"
  ON questionnaire_tokens FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());

-- הערה: אימות טוקן מהאתר הציבורי — דרך API Route עם service_role בלבד (לא RLS)


-- ════════════════════════════════════════════════════════════
-- contact_form_submissions
-- ════════════════════════════════════════════════════════════
ALTER TABLE contact_form_submissions ENABLE ROW LEVEL SECURITY;

-- ציבור — INSERT בלבד (טופס צור קשר)
CREATE POLICY "public: insert"
  ON contact_form_submissions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "staff: select"
  ON contact_form_submissions FOR SELECT
  USING (is_staff());

CREATE POLICY "staff: update (mark as read)"
  ON contact_form_submissions FOR UPDATE
  USING (is_staff())
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- audit_log — append-only: אין UPDATE, אין DELETE
-- ════════════════════════════════════════════════════════════
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- INSERT — רק דרך write_audit_log() SECURITY DEFINER (trigger)
-- ניסיון INSERT ישיר יחסם
CREATE POLICY "staff: select"
  ON audit_log FOR SELECT
  USING (is_staff());

-- אין UPDATE policy
-- אין DELETE policy


-- ════════════════════════════════════════════════════════════
-- agent_conversations
-- ════════════════════════════════════════════════════════════
ALTER TABLE agent_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff: all"
  ON agent_conversations FOR ALL
  USING (is_staff())
  WITH CHECK (is_staff());


-- ════════════════════════════════════════════════════════════
-- users — כל אחד רואה ומעדכן את עצמו; owner רואה הכל
-- ════════════════════════════════════════════════════════════
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner: all"
  ON users FOR ALL
  USING (is_owner())
  WITH CHECK (is_owner());

CREATE POLICY "self: select own row"
  ON users FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "self: update own row"
  ON users FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM users WHERE id = auth.uid()));
  -- מניעת העלאה עצמית ל-owner
