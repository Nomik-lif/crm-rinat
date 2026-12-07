import { describe, expect, it } from 'vitest'
import { buildXlsx, crc32 } from './xlsx'

// Entries are stored uncompressed, so the XML is readable straight from the bytes
const asText = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
})

describe('buildXlsx', () => {
  const file = buildXlsx({ sheetName: 'לקוחות', columns: [{ header: 'טלפון', width: 16 }, { header: 'מספר', width: 8 }], rows: [['050-1234567', 12], ['a<b&"c', null]] })
  const text = asText(file)

  it('is a zip with the parts Excel needs', () => {
    expect(Array.from(file.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04])
    for (const part of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml']) {
      expect(text).toContain(part)
    }
  })
  it('keeps strings as text and numbers as numbers, right to left', () => {
    expect(text).toContain('<c r="A2" s="1" t="inlineStr"><is><t xml:space="preserve">050-1234567</t></is></c>')
    expect(text).toContain('<c r="B2"><v>12</v></c>')
    expect(text).toContain('rightToLeft="1"')
  })
  it('escapes markup characters', () => {
    expect(text).toContain('a&lt;b&amp;&quot;c')
  })
})
