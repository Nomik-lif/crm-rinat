<div dir="rtl">

# CRM-4-Rinat — מערכת ניהול קליניקה

אתר ציבורי ומערכת ניהול לקליניקת העיסוי והשיאצו של רינת בבנימינה.
הממשק בעברית, מימין לשמאל, ומותאם למחשב ולטלפון.

**האתר:** [rinat.lifshits.cc](https://rinat.lifshits.cc)

## מה יש במערכת

- **אתר ציבורי:** הטיפולים, אודות, מיקום, שובר מתנה ויצירת קשר.
- **לקוחות:** כרטיס לקוחה, תמונת פרופיל, חיפוש, זיהוי כפילויות וארכיון (ללא מחיקה).
- **טיפולים:** רישום טיפול, היסטוריה, סיכומים, אזהרות שאינן חוסמות וסוגי טיפולים.
- **שוברים:** הזנה ידנית, גרסאות, מימוש בטיפול ומעקב תוקף.
- **לוח בקרה:** מספרים עיקריים ותזכורות (שוברים לפני פקיעה, ימי הולדת, לקוחות לחזרה ועוד).
- **דוחות:** הכנסות, טיפולים לפי סוג, אמצעי תשלום וזמנים עמוסים.
- **שאלות על הנתונים:** צ׳אט לקריאה בלבד.
- **ייצוא לאקסל:** לקוחות, טיפולים ושוברים.

## צילומי מסך

כל הנתונים בצילומי מערכת הניהול **בדויים** ונוצרו להדגמה בלבד.

### האתר הציבורי

| מחשב | טלפון |
|:---:|:---:|
| <img src="docs/screenshots/public-desktop.jpg" width="620" alt="האתר הציבורי במחשב"> | <img src="docs/screenshots/public-mobile.jpg" width="200" alt="האתר הציבורי בטלפון"> |

### מערכת הניהול — מחשב

**לוח בקרה**

<img src="docs/screenshots/admin-dashboard-desktop.jpg" width="800" alt="לוח בקרה">

**לקוחות**

<img src="docs/screenshots/admin-clients-desktop.jpg" width="800" alt="רשימת לקוחות">

**כרטיס לקוחה**

<img src="docs/screenshots/admin-client-card-desktop.jpg" width="800" alt="כרטיס לקוחה">

**שוברים**

<img src="docs/screenshots/admin-vouchers-desktop.jpg" width="800" alt="רשימת שוברים">

**דוחות**

<img src="docs/screenshots/admin-reports-desktop.jpg" width="800" alt="דוחות">

### מערכת הניהול — טלפון

| לוח בקרה | כרטיס לקוחה | דוחות |
|:---:|:---:|:---:|
| <img src="docs/screenshots/admin-dashboard-mobile.jpg" width="250" alt="לוח בקרה בטלפון"> | <img src="docs/screenshots/admin-client-card-mobile.jpg" width="250" alt="כרטיס לקוחה בטלפון"> | <img src="docs/screenshots/admin-reports-mobile.jpg" width="250" alt="דוחות בטלפון"> |

## טכנולוגיות

- **ממשק:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **מסד נתונים, התחברות ותמונות:** Supabase (PostgreSQL עם הרשאות ברמת שורה)
- **אירוח:** Cloudflare Pages
- **צ׳אט:** Cloudflare Workers AI
- **בדיקות:** Vitest

## סביבות ותהליך עבודה

| סביבה | כתובת | ענף | Supabase |
|-------|-------|-----|----------|
| פיתוח | `dev.rinat.lifshits.cc` | `develop` | `crm-rinat-dev` |
| ייצור | `rinat.lifshits.cc` | `main` | `crm-rinat-prod` |

- כל שינוי עובר דרך Pull Request: קודם ל-`develop`, ואחרי בדיקה ל-`main`.
- שינויים במסד הנתונים נעשים רק בקובצי `supabase/migrations`.
- רשומות בדיקה מתחילות ב-`XXX_`.

## התקנה מקומית

</div>

```bash
npm install
cp .env.local.example .env.local   # fill in the values; never commit this file
npm run dev
npm test
```

<div dir="rtl">

הצ׳אט פועל רק באתר המפורסם (Cloudflare), לא בהרצה מקומית.

## גיבוי

הפקודה קוראת בלבד ושומרת את הטבלאות, התמונות ורשימת המשתמשים בתיקייה `crm-rinat-backups` שבתיקיית המשתמש.
הגיבוי מכיל מידע אמיתי של לקוחות: יש לשמור אותו במקום פרטי ולא להעלות ל-Git.

</div>

```bash
node scripts/backup.mjs dev    # settings: .env.local
node scripts/backup.mjs prod   # settings: .env.production.local
```

<div dir="rtl">

## מסמכים

- [דרישות המוצר ומפת הדרכים](docs/PRD.md)
- [משימות פתוחות](docs/TODO.md)
- [מסמכי עיצוב ותכנון](docs/superpowers)

</div>
