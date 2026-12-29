import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  NEDO_PARAM_COUNT,
  NEDO_WIDTH,
  parseNedoWeights,
} from '../vendor/nedo-web-sim/src/core/weights.ts'
import { loadDefaultWeights } from '../vendor/nedo-web-sim/src/weights/index.ts'

const root = resolve(import.meta.dir, '../vendor/nedo-web-sim/assets/weights')
const manifest = JSON.parse(
  readFileSync(resolve(root, 'nedo-2026-12-05.manifest.json'), 'utf8'),
) as {
  artifacts: { fp32: { payloadCrc32: number }; fp16: { payloadCrc32: number } }
}

describe('vendored NeDO 权重', () => {
  it('解析 fp32 .nedw 且 CRC32 与 manifest 一致', async () => {
    const w = await loadDefaultWeights('fp32')
    expect(w.version).toBe(1)
    expect(w.dtype).toBe('fp32')
    expect(w.width).toBe(NEDO_WIDTH)
    expect(w.depth).toBe(1)
    expect(w.paramCount).toBe(NEDO_PARAM_COUNT)
    expect(w.payloadCrc32).toBe(manifest.artifacts.fp32.payloadCrc32)
    expect(w.fp32.length).toBe(NEDO_PARAM_COUNT)
  })

  it('损坏的 CRC 会被拒绝', () => {
    const raw = readFileSync(resolve(root, 'nedo-2026-12-05.fp32.nedw'))
    const bad = new Uint8Array(raw)
    bad[bad.length - 1] ^= 0xff
    expect(() => parseNedoWeights(bad)).toThrow()
  })
})