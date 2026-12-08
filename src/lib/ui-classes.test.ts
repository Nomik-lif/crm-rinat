import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import { describe, expect, it } from 'vitest'
import config from '../../tailwind.config'
import { genderColors } from './clients/labels'
import { statusColors } from './vouchers/status'

// Tailwind only creates the classes it finds in the files it scans. Colours kept in src/lib
// were silently missing, so some status balloons showed without any colour.
describe('balloon colours', () => {
  it('every status and gender class ends up in the stylesheet', async () => {
    const css = (await postcss([tailwindcss(config)]).process('@tailwind utilities;', { from: undefined })).css
    const missing = [...Object.values(statusColors), ...Object.values(genderColors)].join(' ').split(' ')
      // A leading ! (important) is escaped in the stylesheet selector
      .filter((c) => !css.includes(`.${c.replace('!', '\\!')} {`))
    expect(missing).toEqual([])
  }, 30_000)
})
