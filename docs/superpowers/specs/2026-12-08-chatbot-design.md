# Read-only chatbot: design

Date: 2026-12-08. Status: approved 2026-12-08.

## Why

Rinat should get quick answers about clinic data ("when was she last here?", "who paid for this voucher?")
by typing a question in Hebrew, without hunting through screens. Free or nearly free to run.

## Goals

- A chat box on the Control Panel, and a 💬 link on client, treatment and voucher cards.
- Short Hebrew answers, numbers as digits, every mentioned client / treatment / voucher is a link.
- When nothing is found, or the question is not understood, suggest 1-2 other questions.

## Not goals

- No creating, changing or archiving anything.
- No appointments questions until appointments exist (the bot says so).
- No medical information: questionnaire answers and treatment summary/notes are never read by the chatbot.
- No saved chat history (closing the page clears it). `agent_conversations` is not used yet.
- Packages, receipts, invoices: added when those screens exist.

## Approaches considered

| | How | Trade-off |
|---|---|---|
| **A (chosen)** | AI only identifies the question; the app looks up and writes the answer | Exact numbers, almost no data leaves; only built question types work |
| B | AI sees the data and writes the answer | Flexible, but client data goes out and answers can be wrong |
| C | No AI, buttons and keywords | Free and private, but rigid |

Chosen by Noam: A, using Cloudflare Workers AI, or OpenAI if the Hebrew is not good enough.

## How one question is handled

1. **Hide names (our server).** Client names, alternative names, voucher payer/receiver names and voucher numbers
   found in the question are swapped for placeholders: `מתי {לקוח1} הייתה אצלי?`
   Hebrew prefix letters (ל, מ, ש, ו, ה, ב, כ) are handled.
2. **Identify (AI).** The AI gets the masked question, the list of question types and today's date.
   It returns only a type. The time period is read from the words by fixed rules, which is more dependable.
3. **Check.** Anything outside the allowed types and periods is treated as "not understood".
4. **Answer (our server).** Fixed code reads the data with the signed-in user's permissions, skips deleted records,
   and builds the sentence, the links and the suggestions.

Limit to know: a misspelled name, or a name that is nowhere in the system, cannot be recognised and so reaches
the AI as typed. Nothing else about the person is sent.

Several clients match (two named דנה): the bot lists them and you click the right one.
Opened from a card, or after a previous answer: "her", "this voucher" refer to that item.

## Questions in the first version (23)

| # | Question type | Example |
|---|---|---|
| 1 | Client's last treatment | מתי דנה הייתה אצלי בפעם האחרונה? |
| 2 | The treatment before that one | ומתי לפני זה? |
| 3 | What a client paid recently | כמה דנה שילמה בטיפולים האחרונים? |
| 4 | Client's treatments and total in a period | כמה טיפולים דנה עשתה השנה? |
| 5 | Client's phone | מה הטלפון של דנה? |
| 6 | Who paid for / received a voucher | מי שילם על שובר 234? |
| 7 | Was a voucher redeemed | דנה מימשה את השובר שלה? |
| 8 | Vouchers expiring or expired | אילו שוברים פגים בקרוב? |
| 9 | Active vouchers | כמה שוברים פעילים יש? |
| 10 | Birthdays this week | למי יש יום הולדת השבוע? |
| 11 | Clients who have not visited lately | מי לא הגיעה הרבה זמן? |
| 12 | Income in a period | כמה הכנסתי בחודש שעבר? |
| 13 | Treatments in a period, by type | כמה טיפולים היו החודש? |
| 14 | Appointments (not available yet) | כמה לקוחות יש לי ביום רביעי? |
| 15 | How often a client comes, on average | מה התדירות הגעה ממוצעת של לקוחה? |
| 16 | When a client is expected to return | מתי לקוחה צפוייה לחזור שוב? |
| 17 | Since when a client comes, and how many visits | ממתי דנה מגיעה אליי? |
| 18 | Which treatment a client usually has | איזה טיפול דנה עושה בדרך כלל? |
| 19 | Who is due or overdue to return | מי הייתה אמורה לחזור כבר? |
| 20 | New clients in a period | כמה לקוחות חדשות היו החודש? |
| 21 | Most frequent clients in a period | מי הלקוחות הכי קבועות השנה? |
| 22 | Payments by method in a period | כמה שולם בביט החודש? |
| 23 | A client's vouchers | אילו שוברים קשורים לדנה? |

Average frequency (15) is the plain average of the days between all visits, and needs 2 visits.
Expected return (16, 19) uses the Control Panel's existing forecast: last visit plus the typical (median) gap of
recent visits, and needs 3 visits. With fewer, the bot says there is not enough history.
"A client" in 15 and 16 means the one named, or the one in focus; with neither, the bot asks which client.

Periods: this week, this month, last month, this year, last year, a named month.
Totals use the same rules as the Control Panel (test `XXX_` clients excluded; voucher and package paid
treatments not counted as income), so the two always agree. Asking about a test client by name still works.

## What you see

```
┌─ 💬 שאלות על נתוני הקליניקה ───────────────┐
│ את: מתי דנה לוי הייתה אצלי?                │
│ 🤖 לאחרונה ב-3/12/2026, שיאצו, ₪250.       │
│    [הטיפול]  [כרטיס הלקוחה]                │
│    אולי גם: (כמה שילמה השנה?) (ומתי לפני?) │
│ [ כתבי שאלה…                      ] [שליחה] │
└────────────────────────────────────────────┘
```

The box sits on the Control Panel below the quick actions. 💬 on a card opens it already focused on that item.

## Choosing the AI: the Hebrew test comes first

Before any screen is built:

- 46 Hebrew questions (made-up names) covering all 23 types, including slang, typos and off-topic ones.
  Noam can edit the list to match how Rinat really writes.
- Run on models available on Cloudflare's free plan.
- **Pass:** at least 90% (42 of 46) identified correctly. A miss that says "not understood" is better than a wrong type,
  so the report lists the two separately.
- If none passes, run the same questions on a small OpenAI model. Noam adds the key to the settings directly;
  it is never pasted into chat or committed.

The AI sits behind one small function, so switching provider later changes one file.

## Constraints and calls made by the builder

- Project rule change: CLAUDE.md allows 4 question types reading 4 database views. The views were never created.
  Proposed instead: these 23 fixed types, using the app's existing read functions (no free queries, no AI access
  to the database). CLAUDE.md is updated as part of the work. Approving this design approves the change.
- Cloudflare AI is connected through a binding in `wrangler.toml` (no key to manage). DEV only until you ask
  for production.
- If the daily free allowance runs out or the AI is unreachable, the box says so in Hebrew; nothing else
  in the app is affected.
- Only signed-in users can ask. Questions are limited in length (300 characters).
- Name hiding, answer building and AI reply checking are plain functions with tests.

## Hebrew test result (2026-12-08)

`@cf/meta/llama-3.3-70b-instruct-fp8-fast` (Cloudflare, free plan): 48 of 50 right (44 of 46 real questions, all 4 off-topic
refused). Misses: one "not understood" (תני לי את המספר של…) and one wrong type (next appointment read as expected
return). About 33 neurons a question, so roughly 300 questions a day are free. OpenAI is not needed.

## Changes after first use (2026-12-08)

- Average frequency, expected return and "who has not come lately" need at least 3 visits.
- 💬 on a card opens the questions inside that card (not on the Control Panel).
- Fixed rules double-check the model: a voucher question is never answered with something else.
