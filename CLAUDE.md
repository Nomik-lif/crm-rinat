# CLAUDE.md — CRM-4-Rinat

> קובץ זה מנחה את Claude Code בעבודה על הפרויקט.
> קרא אותו לפני כל פעולה משמעותית.

---

## מה הפרויקט הזה

מערכת ניהול עסק מותאמת אישית לקליניקת שיאצו ועיסוי קטנה (רינת, בנימינה).
אפליקציית Next.js אחת עם שתי Route Groups: אתר ציבורי + Admin panel.
המערכת מיועדת לאישה אחת (רינת) + מפתח אחד (נועם). **לא SaaS. לא multi-tenant.**

---

## Tech Stack

| שכבה | טכנולוגיה |
|------|-----------|
| Framework | Next.js 14 App Router |
| Language | TypeScript (strict) |
| Database | Supabase (PostgreSQL) — Free tier ×2 (Dev + Prod) |
| Auth | Supabase Auth |
| Hosting | Cloudflare Pages (`@cloudflare/next-on-pages`) |
| Storage | Supabase Storage (שוברים PDF/PNG) |
| Vouchers | Google Slides API → PDF + PNG |
| AI | Claude API (Query Chatbot + Data Entry Agent — Roadmap v1.1) |
| Fuzzy Search | pg_trgm (server) + Fuse.js (client) |
| Styling | Tailwind CSS |
| RTL | כל ה-UI בעברית, `dir="rtl"` |

---

## ארכיטקטורת Routes

```
app/
├── (public)/              # אתר לקוחות — ללא auth
│   ├── page.tsx           # דף בית
│   ├── about/page.tsx
│   ├── services/page.tsx
│   └── contact/page.tsx
└── (admin)/
    └── admin/             # מערכת ניהול — Supabase Auth מגן
        ├── layout.tsx     # בדיקת session
        ├── page.tsx       # Dashboard
        ├── clients/
        ├── treatments/
        ├── vouchers/
        ├── packages/
        ├── appointments/
        ├── finance/
        └── settings/
```

---

## כללי קוד — חובה לקיים

### 🔴 אבטחה — קווים אדומים

- **סודות ב-`.env.local` בלבד — לעולם לא ב-git**
- **`SUPABASE_SERVICE_ROLE_KEY` — Server Side בלבד. לעולם לא `NEXT_PUBLIC_`**
- כל קריאה ל-`supabaseAdmin` (service role) רק מ-Server Components / Route Handlers / Edge Functions
- Client components משתמשים רק ב-`supabaseClient` (anon key + RLS)

```typescript
// ✅ נכון — Server Component / Route Handler
import { createClient } from '@/lib/supabase/server'

// ✅ נכון — Client Component  
import { createClient } from '@/lib/supabase/client'

// ❌ אסור
const supabase = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY) // Client Side!
```

### 🔴 מסד נתונים — Soft Delete בלבד

**לעולם אין `DELETE` על נתוני לקוחות.** תמיד Soft Delete:

```typescript
// ✅ נכון
await supabase
  .from('clients')
  .update({
    deleted_at: new Date().toISOString(),
    deleted_by: userId,
    deletion_reason: reason,
  })
  .eq('id', clientId)

// ❌ אסור לחלוטין
await supabase.from('clients').delete().eq('id', clientId)
```

כל קריאה לנתונים חייבת לסנן: `.is('deleted_at', null)`

### 🔴 is_locked — שדות פיננסיים

שדות `price` ו-`payment_method` בטבלת `treatments` נעולים לאחר הפקת קבלה.
לפני עדכון — בדוק `is_locked`:

```typescript
if (treatment.is_locked) {
  throw new Error('לא ניתן לשנות פרטים פיננסיים לאחר הפקת קבלה')
}
```

---

## כללי DB — קונבנציות

- **timestamps** — מאוחסן UTC, מוצג `Asia/Jerusalem`
- **מחירים** — `INTEGER` בלבד (ש"ח שלם). אין `DECIMAL`, אין `FLOAT`
- **payment_method** — ערכים בעברית: `מזומן | אשראי | ביט | פייבוקס | העברה | שובר | חבילה`
- **IDs** — `UUID` תמיד. לעולם לא מספרים סדרתיים חשופים ב-URL
- **voucher_number** — format `VOC-YYYY-NNNN` (יוצר ב-Server Side)
- אין `UNIQUE` constraint על phone — אמא ובת יכולות לשתף מספר

### Audit Log — SET LOCAL לפני כל פעולה

```typescript
// כל Server Action / Route Handler שמבצע שינוי DB:
await supabase.rpc('set_audit_context', {
  p_user_id: session.user.id,
  p_medium: 'admin_ui',      // 'admin_ui' | 'chatbot' | 'system'
  p_is_agent: false,
})
// ואז — הפעולה עצמה
```

---

## Supabase CLI — Migrations

**לעולם לא לשנות סכמה דרך Supabase Dashboard.** רק דרך migration files:

```bash
# יצירת migration חדש
supabase migration new <שם_השינוי>

# הפעלה על Dev
supabase db push --db-url "$DEV_DB_URL"

# הפעלה על Production (רק אחרי בדיקה על Dev)
supabase db push --db-url "$PROD_DB_URL"
```

Migration files: `supabase/migrations/YYYYMMDDHHMMSS_description.sql`

---

## AI Agents — כללי אבטחה (Roadmap v1.1)

### Query Chatbot
- גישה ל-**Views בלבד** — לא לטבלאות ישירות
- Views מוגדרים מראש: `v_client_summary`, `v_monthly_income`, `v_active_vouchers`
- **אין גישה ל-`medical_questionnaire`**
- Row limit מוגדר בכל View

### Data Entry Agent
- **State Machine קשיח — שני שלבים תמיד:**
  1. Agent מחזיר JSON preview card
  2. רק לחיצת כפתור פיזית → ביצוע
- `idempotency_key` חובה על כל בקשה
- Agent לא פועל ללא אישור מפורש

---

## Cloudflare Pages — הגדרות

```toml
# wrangler.toml
name = "crm-4-rinat"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".vercel/output/static"
```

```json
// package.json scripts
"build:cf": "npx @cloudflare/next-on-pages",
"preview": "npx wrangler pages dev .vercel/output/static"
```

Branches:
- `main` → `rinat.lifshits.cc` (Production)
- `develop` → `dev.rinat.lifshits.cc` (Development)

---

## GitHub Actions — Keepalive

Supabase Free tier מושהה לאחר 7 ימי חוסר פעילות.
קובץ `.github/workflows/keepalive.yml` שולח ping כל 3 ימים.
**לא למחוק את הקובץ הזה.**

---

## סביבות

| משתנה | Dev | Prod |
|-------|-----|------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL של פרויקט Dev | URL של פרויקט Prod |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key Dev | anon key Prod |
| `SUPABASE_SERVICE_ROLE_KEY` | service role Dev | service role Prod |
| `GOOGLE_CLIENT_ID` | ← משותף → | ← משותף → |
| `GOOGLE_CLIENT_SECRET` | ← משותף → | ← משותף → |
| `ANTHROPIC_API_KEY` | ← משותף → | ← משותף → |

כל המשתנים ב-`.env.local` (Dev) ו-Cloudflare Pages Environment Variables (Prod).
`.env.local` לא נמצא ב-git (`.gitignore`).

---

## חוק הגנת הפרטיות (תיקון 13)

- Privacy Notice בטופס צור קשר ובשאלון רפואי
- בקשת "מחיקה" = Soft Delete + מכתב אישור בלבד
- Log גישה ל-`medical_questionnaire` בנפרד ב-`audit_log`
- נועם — ללא גישה ברירת מחדל ל-`medical_questionnaire`

---

## מה לא לגעת בו

| קובץ/תיקייה | סיבה |
|-------------|------|
| `supabase/migrations/` | רק להוסיף, לעולם לא לשנות migrations קיימים |
| `.env.local` | סודות — לעולם לא ב-git |
| `audit_log` table | append-only — אין UPDATE, אין DELETE |
| `medical_questionnaire` | גישה מוגבלת — לא לחשוף ב-API ציבורי |
