import { afterEach, describe, expect, it } from 'vitest'
import { classify, ModelUnavailable } from './model'

const KEY = Symbol.for('__cloudflare-request-context__')
const globals = globalThis as unknown as Record<symbol, unknown>
const withAi = (run: (model: string, input: { messages: { content: string }[] }) => unknown) => {
  globals[KEY] = { env: { AI: { run: async (m: string, i: never) => run(m, i) } } }
}

afterEach(() => { delete globals[KEY] })

describe('classify', () => {
  it('reads either reply shape of the model', async () => {
    withAi(() => ({ choices: [{ message: { content: '{"intent":"income","period":null}' } }] }))
    expect(await classify('כמה הכנסתי?', '2026-12-08')).toBe('income')
    withAi(() => ({ response: { intent: 'birthdays', period: null } }))
    expect(await classify('מי חוגגת?', '2026-12-08')).toBe('birthdays')
  })
  it('sends only the prompt and the masked question', async () => {
    let sent: string[] = []
    withAi((_, input) => { sent = input.messages.map((m) => m.content); return { response: '' } })
    expect(await classify('מתי {לקוחה} הגיעה?', '2026-12-08')).toBeNull()
    expect(sent).toHaveLength(2)
    expect(sent[1]).toBe('מתי {לקוחה} הגיעה?')
  })
  it('reports the model as unavailable when there is no binding or the call fails', async () => {
    await expect(classify('x', '2026-12-08')).rejects.toBeInstanceOf(ModelUnavailable)
    withAi(() => { throw new Error('daily limit') })
    await expect(classify('x', '2026-12-08')).rejects.toBeInstanceOf(ModelUnavailable)
  })
})
