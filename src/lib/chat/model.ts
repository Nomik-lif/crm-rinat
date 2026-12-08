import { buildMessages, parseReply, type Intent, type Message } from './intents'

// The only file that knows which AI is used. Switching provider changes this file alone.

/** Passed the Hebrew test in hebrew-cases.json: 48 of 50 (2026-12-08). About 33 neurons a question. */
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

export class ModelUnavailable extends Error {}

type AiResult = { response?: unknown; choices?: { message?: { content?: string } }[] }
type Ai = { run(model: string, input: { messages: Message[]; max_tokens: number; temperature: number }): Promise<AiResult> }

/**
 * The Workers AI binding from wrangler.toml. Read the same way getRequestContext() of
 * @cloudflare/next-on-pages does it; that package is not a dependency (its peer range excludes our Next).
 */
function binding(): Ai | undefined {
  const context = (globalThis as unknown as Record<symbol, { env?: { AI?: Ai } } | undefined>)[Symbol.for('__cloudflare-request-context__')]
  return context?.env?.AI
}

/** Which kind of question this is, or null. `masked` must already have names and numbers hidden. */
export async function classify(masked: string, today: string): Promise<Intent | null> {
  const ai = binding()
  if (!ai) throw new ModelUnavailable('no AI binding')
  let result: AiResult
  try {
    result = await ai.run(MODEL, { messages: buildMessages(masked, today), max_tokens: 60, temperature: 0 })
  } catch (error) {
    console.error('chat model call failed', error)
    throw new ModelUnavailable('model call failed')
  }
  const content = result.choices?.[0]?.message?.content ?? result.response ?? ''
  return parseReply(typeof content === 'string' ? content : JSON.stringify(content))
}
