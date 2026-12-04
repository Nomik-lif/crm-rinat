# סכמת מסד נתונים — CRM-4-Rinat
**גרסה:** v0.7  
**תאריך:** 2026-12-03  
**סטטוס:** מאושר ל-MVP  
**DB:** Supabase (PostgreSQL), RLS על כל הטבלאות

---

## עקרונות כלליים

- **Soft Delete** — כל מחיקה היא רכה בלבד. **אין** `is_deleted BOOLEAN`. במקומו:
  ```sql
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
  ```
  כל קריאה מסוננת: `WHERE deleted_at IS NULL`
- כל טבלה ראשית כוללת `created_at` ו-`updated_at`
- `updated_at` מתעדכן דרך Trigger (לא ידנית)
- כל `id` הוא `UUID DEFAULT gen_random_uuid()`
- מחירים: `INTEGER` בלבד (ש"ח שלם, אף פעם לא עשרוני)
- שפה: ממשק בעברית, DB באנגלית (פרט ל-`payment_method` שנשמר בעברית — ראה הערה)
- **payment_method** — ערכים בעברית: `מזומן | אשראי | ביט | פייבוקס | העברה | שובר | חבילה`
- כל timestamp — UTC בבסיס הנתונים, תצוגה ב-`Asia/Jerusalem` ב-UI
- **GitHub Actions keepalive** — cron כל 2-3 ימים כדי למנוע pause ב-Supabase Free tier

---

## טבלאות

---

### `clients` — לקוחות

```sql
CREATE TABLE clients (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ,
  first_name          TEXT        NOT NULL,
  last_name           TEXT        NOT NULL,
  phone               TEXT,
  email               TEXT,
  gender              TEXT        NOT NULL DEFAULT 'female'
                      CHECK (gender IN ('female', 'male', 'other')),
  birth_daymonth      TEXT        CHECK (birth_daymonth ~ '^\d{2}/\d{2}$'),  -- 'DD/MM', nullable
  birth_year          SMALLINT    CHECK (birth_year BETWEEN 1900 AND 2100),   -- nullable
  address             TEXT,
  referral_source     TEXT,       -- מקור הפנייה (המלצה / אתר / אחר)
  allow_marketing     BOOLEAN     NOT NULL DEFAULT false,
  marketing_consent_at TIMESTAMPTZ,
  marketing_revoked_at TIMESTAMPTZ,
  notes               TEXT,
  special_price       INTEGER,    -- מחיר אישי עבור לקוחה זו
  related_client_ids  UUID[],     -- stub; Roadmap: להחליף בטבלת קישור
  is_active           BOOLEAN     NOT NULL DEFAULT true,
  -- Soft Delete
  deleted_at          TIMESTAMPTZ DEFAULT NULL,
  deleted_by          UUID        REFERENCES auth.users(id),
  deletion_reason     TEXT
);
```

---

### `treatment_types` — סוגי טיפולים

```sql
CREATE TABLE treatment_types (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ,
  name             TEXT        NOT NULL,
  description      TEXT,
  default_price    INTEGER,
  duration_minutes INTEGER,
  is_active        BOOLEAN     NOT NULL DEFAULT true
  -- אין Soft Delete — טיפולים מושבתים דרך is_active
);
```

---

### `treatments` — טיפולים שבוצעו

```sql
CREATE TABLE treatments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_date    TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ,
  client_id         UUID        NOT NULL REFERENCES clients(id),
  treatment_type_id UUID        REFERENCES treatment_types(id),
  duration_minutes  INTEGER,
  price             INTEGER,
  payer_client_id   UUID        REFERENCES clients(id),  -- לקוחה אחרת שמשלמת
  payer_name        TEXT,                                  -- משלם/ת חיצוני/ת (טקסט חופשי)
  payment_method    TEXT        CHECK (payment_method IN
                      ('מזומן','אשראי','ביט','פייבוקס','העברה','שובר','חבילה','ממתין')),
  voucher_id        UUID        REFERENCES vouchers(id),
  package_id        UUID        REFERENCES packages(id),
  receipt_id        UUID        REFERENCES receipts(id),
  is_locked         BOOLEAN     NOT NULL DEFAULT false,  -- נועל price + payment_method לאחר הפקת קבלה
  summary           TEXT,
  notes             TEXT,
  -- Soft Delete
  deleted_at        TIMESTAMPTZ DEFAULT NULL,
  deleted_by        UUID        REFERENCES auth.users(id),
  deletion_reason   TEXT
);
-- אם payer_client_id = NULL ו-payer_name = NULL → client_id הוא המשלמת
-- voucher_id ו-package_id: nullable; מאוכלסים לפי payment_method
```

---

### `appointments` — תורים

```sql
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
```

---

### `vouchers` — שוברי מתנה

```sql
CREATE TABLE vouchers (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ,
  voucher_number   TEXT        NOT NULL UNIQUE,  -- format: VOC-YYYY-NNNN
  client_id        UUID        REFERENCES clients(id),  -- המקבלת (nullable)
  paidby_name      TEXT,        -- שם המזמין
  paidby_phone     TEXT,
  treatment_type_id UUID       REFERENCES treatment_types(id),  -- סוג טיפול לניצול
  amount_paid      INTEGER,
  valid_until      DATE,
  status           TEXT        NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active','used','expired','cancelled')),
  used_at          TIMESTAMPTZ,
  redeemed_by      UUID        REFERENCES auth.users(id),  -- מי ביצע את הניצול
  treatment_id     UUID        REFERENCES treatments(id),  -- הטיפול שבו נוצל
  is_compensation  BOOLEAN     NOT NULL DEFAULT false,
  scheduled_send   TIMESTAMPTZ,  -- stub: לשוברי מתנה עם תאריך שליחה מתוזמן
  notes            TEXT,
  -- Soft Delete
  deleted_at       TIMESTAMPTZ DEFAULT NULL,
  deleted_by       UUID        REFERENCES auth.users(id),
  deletion_reason  TEXT
);
```

---

### `packages` — חבילות טיפולים

```sql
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
```

---

### `package_sessions` — מעקב סשנים בחבילות

```sql
-- בעבר: voucher_transactions. שם חדש: package_sessions
CREATE TABLE package_sessions (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  package_id    UUID        NOT NULL REFERENCES packages(id),
  treatment_id  UUID        REFERENCES treatments(id),
  session_number INTEGER    NOT NULL,  -- מספר הסשן בחבילה (1, 2, 3...)
  performed_by  UUID        REFERENCES auth.users(id),
  notes         TEXT
  -- אין Soft Delete — סשן שבוצע הוא עובדה היסטורית
);
```

---

### `receipts` — קבלות (MVP)

```sql
CREATE TABLE receipts (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ,
  client_id      UUID        NOT NULL REFERENCES clients(id),
  receipt_number TEXT        NOT NULL UNIQUE,
  receipt_date   DATE        NOT NULL,
  amount         INTEGER     NOT NULL,
  payment_method TEXT        CHECK (payment_method IN
                   ('מזומן','אשראי','ביט','פייבוקס','העברה','שובר','חבילה')),
  treatment_id   UUID        REFERENCES treatments(id),
  notes          TEXT,
  file_url       TEXT,
  -- Soft Delete
  deleted_at     TIMESTAMPTZ DEFAULT NULL,
  deleted_by     UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);
```

---

### `invoices` — חשבוניות מס (Roadmap 2027)

```sql
CREATE TABLE invoices (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ,
  client_id      UUID        NOT NULL REFERENCES clients(id),
  invoice_number TEXT        NOT NULL UNIQUE,
  invoice_date   DATE        NOT NULL,
  amount         INTEGER     NOT NULL,
  vat_amount     INTEGER,
  total_amount   INTEGER,
  notes          TEXT,
  file_url       TEXT,
  -- Soft Delete
  deleted_at     TIMESTAMPTZ DEFAULT NULL,
  deleted_by     UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);
-- נפתח רק כשיהיה צורך בחשבוניות מס (עוסק מורשה; צפי: 2027)
```

---

### `expenses` — הוצאות

```sql
CREATE TABLE expenses (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ,
  expense_date DATE        NOT NULL,
  amount       INTEGER     NOT NULL,
  category     TEXT,
  vendor       TEXT,
  receipt_num  TEXT,
  description  TEXT,
  file_url     TEXT,
  -- Soft Delete
  deleted_at   TIMESTAMPTZ DEFAULT NULL,
  deleted_by   UUID        REFERENCES auth.users(id),
  deletion_reason TEXT
);
```

---

### `medical_questionnaire` — שאלון רפואי

```sql
CREATE TABLE medical_questionnaire (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ,
  client_id             UUID        NOT NULL REFERENCES clients(id) UNIQUE,
  general_health        TEXT,
  current_medications   TEXT,
  surgeries_history     TEXT,
  chronic_conditions    TEXT,
  is_pregnant           BOOLEAN,
  pain_areas            TEXT,
  allergies             TEXT,
  treatment_reason      TEXT,
  previous_treatments   TEXT,
  contraindications     TEXT,
  signature_date        DATE,
  notes                 TEXT
  -- אין Soft Delete — שאלון רפואי נשמר לצמיתות (חוק הגנת הפרטיות)
);
-- RLS: גישה מלאה לרינת בלבד; נועם — ללא גישה ברירת מחדל (Roadmap: Break Glass)
-- Log גישה בנפרד ב-audit_log
```

---

### `questionnaire_tokens` — טוקנים לשאלון ציבורי

```sql
CREATE TABLE questionnaire_tokens (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  client_id  UUID        NOT NULL REFERENCES clients(id),
  token      UUID        NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  expires_at TIMESTAMPTZ NOT NULL,  -- ברירת מחדל: 7 ימים
  used_at    TIMESTAMPTZ            -- NULL = טרם נוצל
);
-- Purge: מחיקה פיזית של רשומות שפג תוקפן ו-used_at IS NOT NULL לאחר 30 יום
-- (cron בתוך Supabase Edge Function או GitHub Actions)
```

---

### `users` — פרופיל מנהלים (Extension של Supabase Auth)

```sql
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
```

---

### `contact_form_submissions` — פניות מהאתר

```sql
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
  -- אין Soft Delete — פניות נשמרות לצמיתות
);
```

---

### `audit_log` — לוג שינויי נתונים

```sql
CREATE TABLE audit_log (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  performed_by   UUID        REFERENCES auth.users(id),
  medium         TEXT,       -- 'admin_ui' | 'app_text' | 'chatbot' | 'system'
  is_agent       BOOLEAN     NOT NULL DEFAULT false,
  change_summary TEXT        NOT NULL,
  table_name     TEXT        NOT NULL,
  record_id      UUID        NOT NULL,
  operation      TEXT        NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
  data_before    JSONB,      -- NULL ב-INSERT
  data_after     JSONB       -- NULL ב-DELETE
);
-- Trigger מגדיר SET LOCAL לפני כל פעולה:
--   SET LOCAL app.user_id = '<uuid>';
--   SET LOCAL app.medium  = 'admin_ui';
--   SET LOCAL app.is_agent = 'false';
-- כישלון בכתיבה לא חוסם את הפעולה עצמה
```

---

### `agent_conversations` — היסטוריית שיחות AI

```sql
CREATE TABLE agent_conversations (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id       UUID        REFERENCES auth.users(id),
  medium        TEXT        NOT NULL,  -- 'chatbot' | 'data_entry'
  agent_type    TEXT        NOT NULL,  -- 'query' | 'data_entry' | 'voucher'
  input_text    TEXT,
  response_text TEXT,
  action_taken  TEXT,
  action_params JSONB,
  action_result TEXT        CHECK (action_result IN ('confirmed','rejected','pending','error')),
  error_message TEXT,
  idempotency_key TEXT UNIQUE  -- למניעת כפילויות בפעולות Agent
);
```

---

## Triggers נדרשים

```sql
-- 1. updated_at אוטומטי
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ליישם על: clients, treatment_types, treatments, appointments,
--           vouchers, packages, receipts, invoices, expenses,
--           medical_questionnaire, users

-- 2. Audit Log — Session Variables
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
  v_medium  TEXT;
  v_is_agent BOOLEAN;
BEGIN
  v_user_id  := NULLIF(current_setting('app.user_id',  true), '')::UUID;
  v_medium   := COALESCE(current_setting('app.medium',   true), 'system');
  v_is_agent := COALESCE(current_setting('app.is_agent', true), 'false')::BOOLEAN;

  INSERT INTO audit_log (performed_by, medium, is_agent, change_summary,
                          table_name, record_id, operation, data_before, data_after)
  VALUES (v_user_id, v_medium, v_is_agent,
          TG_OP || ' on ' || TG_TABLE_NAME,
          TG_TABLE_NAME,
          COALESCE(NEW.id, OLD.id),
          TG_OP,
          CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
          CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END);
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;  -- כישלון ב-audit לא חוסם את הפעולה
END;
$$ LANGUAGE plpgsql;
```

---

## Extensions נדרשים

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- fuzzy search על שמות לקוחות
```

---

## Roadmap סכמה

| גרסה | שינוי |
|------|-------|
| MVP | כל הטבלאות למעט `invoices` |
| v0.7 | Soft Delete מלא (deleted_at/by/reason), `package_sessions`, `questionnaire_tokens`, `voucher_number`, `is_locked`, `allow_marketing`, `idempotency_key` |
| 2027 | `invoices` — חשבוניות מס עם מע"מ (עוסק מורשה) |
| Roadmap | `client_relationships` — טבלת קישור במקום `related_client_ids UUID[]` |
