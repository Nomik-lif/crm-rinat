import { describe, expect, it } from 'vitest'
import cases from './hebrew-cases.json'
import { buildMessages, INTENTS, parseReply } from './intents'

describe('parseReply', () => {
  it('reads the type, even with text around the JSON', () => {
    expect(parseReply('{"intent":"income","period":"last_month"}')).toBe('income')
    expect(parseReply('sure:\n```json\n{"intent":"last_treatment","period":null}\n```')).toBe('last_treatment')
  })
  it('is null for an unknown type, "unknown" or broken text', () => {
    expect(parseReply('{"intent":"delete_client"}')).toBeNull()
    expect(parseReply('{"intent":"unknown"}')).toBeNull()
    expect(parseReply('no idea {')).toBeNull()
  })
})

describe('buildMessages', () => {
  it('sends the date, every type and the question, which stays the user message', () => {
    const [system, user] = buildMessages('כמה הכנסתי?', '2026-12-08')
    expect(system.content).toContain('2026-12-08')
    for (const id of Object.keys(INTENTS)) expect(system.content).toContain(id)
    expect(user).toEqual({ role: 'user', content: 'כמה הכנסתי?' })
  })
})

describe('Hebrew test cases', () => {
  it('cover every type twice, and none repeats a prompt example', () => {
    for (const id of Object.keys(INTENTS)) expect(cases.filter((c) => c.intent === id)).toHaveLength(2)
    const examples: string[] = Object.values(INTENTS).map((i) => i.example)
    expect(cases.filter((c) => examples.includes(c.q))).toEqual([])
  })
})
