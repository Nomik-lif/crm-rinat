/** A three-way list filter: leave such items out, mix them in, or show only them. */
export type Scope = 'without' | 'with' | 'only'

/** `matches` says whether the item is one of "such items" (archived, expired). */
export const inScope = (matches: boolean, scope: Scope) => (scope === 'with' ? true : scope === 'only' ? matches : !matches)

export const archiveLabels: Record<Scope, string> = { without: 'ללא ארכיון', with: 'כולל ארכיון', only: 'רק ארכיון' }
export const expiredLabels: Record<Scope, string> = { without: 'ללא פגי-תוקף', with: 'כולל פגי תוקף', only: 'רק פגי התוקף' }
export const versionLabels: Record<Scope, string> = { without: 'ללא גרסאות קודמות', with: 'גם גרסאות קודמות', only: 'רק עם גרסאות קודמות' }
