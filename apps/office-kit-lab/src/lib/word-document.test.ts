import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { loadPages } from '@extend-ai/pages'
import {
  listEditableParagraphs,
  parseWordBytes,
  serializeWordDocx,
  setParagraphText,
  verifyParagraphText,
} from './word-document'

const samplePath = join(import.meta.dir, '../../public/samples/sample.docx')

describe('word-document', () => {
  test('parse sample docx and round-trip paragraph edit', async () => {
    const pages = await loadPages()
    const bytes = readFileSync(samplePath)
    const parsed = parseWordBytes(pages, bytes)
    expect(parsed.parseMs).toBeGreaterThan(0)
    expect(parsed.bundle.blocks).toBeArray()

    const paras = listEditableParagraphs(parsed.model)
    expect(paras.length).toBeGreaterThan(0)

    const target = paras[paras.length - 1]!
    const marker = '单测标记-' + Date.now()
    setParagraphText(target, marker)

    const out = serializeWordDocx(pages, parsed.model, parsed.packageRef)
    expect(out.byteLength).toBeGreaterThan(1000)
    expect(verifyParagraphText(pages, out, marker)).toBe(true)
  })
})