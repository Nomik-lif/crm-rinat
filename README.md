# CRM-4-Rinat — מערכת ניהול קליניקה

מערכת ניהול דיגיטלית לקליניקת שיאצו ועיסוי של ריינט.

## טכנולוגיות

- **Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **DB:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth
- **AI:** Claude API (Anthropic)

## סביבות

| סביבה | Supabase |
|-------|----------|
| Dev | `crm-rinat-dev` |
| Production | `crm-rinat-prod` |

## התקנה מקומית

```bash
npm install
cp .env.local.example .env.local
# מלא את הערכים ב-.env.local
npm run dev
```
