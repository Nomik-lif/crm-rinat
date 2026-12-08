'use server'

import { createClient } from '@/lib/supabase/server'
import { jerusalemToday } from '@/lib/vouchers/status'
import { loadChatData } from '@/lib/chat/data'
import { mask } from '@/lib/chat/mask'
import { classify, ModelUnavailable } from '@/lib/chat/model'
import { respond, type Focus, type Reply } from '@/lib/chat/respond'

const MAX_LENGTH = 300

const plain = (text: string): Reply => ({ text, lines: [], links: [], suggestions: [], choices: [], focus: null })

/** Answers one question. Read only: nothing here writes to the database. */
export async function ask(question: string, focus: Focus | null): Promise<Reply> {
  const text = typeof question === 'string' ? question.trim() : ''
  if (!text) return plain('אפשר לכתוב שאלה.')
  if (text.length > MAX_LENGTH) return plain(`השאלה ארוכה מדי (עד ${MAX_LENGTH} תווים).`)

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return plain('צריך להתחבר מחדש כדי לשאול.')

    const now = new Date()
    const { otherNames, ...data } = await loadChatData()
    const mentions = mask(text, data.clients, data.vouchers.map((v) => v.voucher_number), otherNames)
    const intent = await classify(mentions.masked, jerusalemToday(now))
    return respond({ question: text, intent, focus, mentions, data, now })
  } catch (error) {
    if (error instanceof ModelUnavailable) {
      return plain('שירות השאלות לא זמין כרגע (ייתכן שהמכסה היומית נגמרה). אפשר לנסות שוב מאוחר יותר.')
    }
    console.error('chat failed', error)
    return plain('משהו השתבש. אפשר לנסות שוב.')
  }
}
