/** Parsing of the legacy client name list used by scripts/import-clients.ts. */

export type LegacyName = {
  first_name: string
  last_name: string
  /** The cleaned original line: identifies the client in the old data, for re-runs and the treatments import. */
  legacy_ref: string
  /** True when a government ID number was found in the line and left out. */
  removedId: boolean
}

// 7 to 9 digits, alone or in brackets: an Israeli ID number. It is never imported.
const ID_NUMBER = /\(\s*\d{7,9}\s*\)|\b\d{7,9}\b/g

/** First word is the first name; everything after it, brackets included, is the last name. */
export function parseLegacyName(line: string): LegacyName {
  const clean = line.replace(ID_NUMBER, ' ').replace(/\s+/g, ' ').trim()
  const [first = '', ...rest] = clean.split(' ')
  return {
    first_name: first,
    last_name: rest.join(' '),
    legacy_ref: clean,
    removedId: line.search(ID_NUMBER) >= 0,
  }
}
