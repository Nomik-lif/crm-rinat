'use client'

import { useEffect, useRef, useState } from 'react'
import Link from '@/components/ui/AppLink'
import { ask } from '@/lib/actions/chat'
import { withFrom } from '@/lib/nav/from'
import type { Focus, Reply } from '@/lib/chat/respond'

type Turn = { question: string; reply: Reply | null }

const STARTERS = ['כמה הכנסתי החודש?', 'אילו שוברים פגים בקרוב?', 'מי הייתה אמורה לחזור כבר?']
const chip = 'rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50'

/**
 * The read-only question box. The conversation lives only in this page: nothing is saved.
 * On a card, `about` is that card's item ("her" and "this voucher" refer to it) and `source` is its path,
 * so a card opened from an answer can link back.
 */
type Props = {
  about?: { focus: Focus; label: string; suggestions: string[] } | null
  title?: string
  source?: string
}

export default function ChatBox({ about = null, title = 'שאלות על נתוני הקליניקה', source }: Props) {
  const to = (href: string) => withFrom(href, source ?? null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [focus, setFocus] = useState<Focus | null>(about?.focus ?? null)
  const [busy, setBusy] = useState(false)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [turns])

  async function send(question: string, withFocus: Focus | null = focus) {
    if (!question.trim() || busy) return
    setBusy(true)
    setText('')
    setTurns((t) => [...t, { question, reply: null }])
    let reply: Reply
    try {
      reply = await ask(question, withFocus)
    } catch {
      reply = { text: 'אין חיבור כרגע. אפשר לנסות שוב.', lines: [], links: [], suggestions: [], choices: [], focus: null }
    }
    // An answer about the whole clinic keeps the item we were talking about
    setFocus(reply.focus ?? withFocus)
    setTurns((t) => [...t.slice(0, -1), { question, reply }])
    setBusy(false)
  }

  const suggestions = turns.length ? [] : about?.suggestions ?? STARTERS

  return (
    <section id="chat" className="scroll-mt-4 rounded-xl border border-gray-100 bg-white p-4">
      <h2 className="text-lg font-bold text-gray-900">💬 {title}</h2>
      <p className="text-xs text-gray-500">קריאה בלבד: שום דבר לא משתנה. השיחה לא נשמרת.</p>

      {turns.length > 0 && (
        <div ref={log} className="mt-3 max-h-96 space-y-3 overflow-y-auto" aria-live="polite">
          {turns.map(({ question, reply }, i) => (
            <div key={i} className="space-y-2">
              <p className="w-fit rounded-lg bg-blue-50 px-3 py-1.5 text-sm text-gray-900">{question}</p>
              {!reply && <div className="h-8 w-2/3 animate-pulse rounded-lg bg-gray-100" aria-label="טוען" />}
              {reply && (
                <div className="space-y-1.5 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-900">
                  <p>{reply.text}</p>
                  {reply.lines.length > 0 && (
                    <ul className="space-y-0.5">
                      {reply.lines.map((line, n) => (
                        <li key={n}>
                          {line.href ? <Link href={to(line.href)} className="text-blue-600 hover:underline">{line.text}</Link> : line.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {reply.links.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {reply.links.map((l) => <Link key={l.href} href={to(l.href)} className="font-medium text-blue-600 hover:underline">{l.label}</Link>)}
                    </div>
                  )}
                  {(reply.choices.length > 0 || reply.suggestions.length > 0) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {reply.choices.map((c) => (
                        <button key={c.focus.id} type="button" disabled={busy} className={chip} onClick={() => send(question, c.focus)}>{c.label}</button>
                      ))}
                      {reply.suggestions.map((s) => (
                        <button key={s} type="button" disabled={busy} className={chip} onClick={() => send(s)}>{s}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((s) => <button key={s} type="button" disabled={busy} className={chip} onClick={() => send(s)}>{s}</button>)}
        </div>
      )}

      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          aria-label="שאלה"
          placeholder="מה לבדוק? למשל: כמה טיפולים היו החודש?"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          שליחה
        </button>
      </form>
    </section>
  )
}
