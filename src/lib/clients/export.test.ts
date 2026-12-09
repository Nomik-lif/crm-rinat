import { describe, expect, it } from 'vitest'
import { exportColumns, exportRow, type ExportClient } from './export'

const client: ExportClient = {
  client_number: 12, legacy_ref: 'דנה לוי', first_name: 'דנה', last_name: 'לוי', gender: 'male', phone: '050-1234567', phone2: '052-7654321',
  email: null, birth_daymonth: '03/05', birth_year: 1985, address: null, notes: 'הערה', special_price: 200,
  referral_source: null, allow_marketing: true, created_at: '2026-03-05T22:30:00Z',
  import_source: null, alternative_names: ['דני', 'דנוש'],
}

describe('exportRow', () => {
  it('has one value per column, in the template order after the client number', () => {
    const row = exportRow(client)
    expect(row).toHaveLength(exportColumns.length)
    expect(row).toEqual([
      12, 'דנה לוי', 'דנה', 'לוי', 'זכר', '050-1234567', '052-7654321', null, '03/05', '1985', null, 'הערה', '200', null, 'כן',
      '06/03/2026', 'דני, דנוש',
    ])
  })
  it('leaves the join date empty for imported clients, whose creation date is only the import date', () => {
    expect(exportRow({ ...client, import_source: 'legacy_onboarding' })[15]).toBeNull()
  })
})
