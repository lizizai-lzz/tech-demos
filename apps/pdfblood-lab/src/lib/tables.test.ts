import { describe, expect, test } from 'bun:test'
import { tableToCsv, tableToMarkdown, tablesToJson } from './tables'

const sample = [
  ['Item', 'Qty'],
  ['A', '1'],
]

describe('table serialization', () => {
  test('markdown pipe table', () => {
    expect(tableToMarkdown(sample)).toContain('Item | Qty')
  })

  test('csv escapes quotes', () => {
    expect(tableToCsv([['say "hi"']])).toBe('"say ""hi"""')
  })

  test('json roundtrip shape', () => {
    const json = tablesToJson([{ page: 1, index: 0, rows: sample }])
    const parsed = JSON.parse(json) as unknown[]
    expect(parsed).toHaveLength(1)
  })
})