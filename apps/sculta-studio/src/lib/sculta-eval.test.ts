import { describe, expect, test } from 'bun:test'
import { getPreset, SCULTA_PRESETS, pickFocusInvariants } from './presets'
import { loadSculta } from 'sculta-3d'
import { runScultaEval } from './sculta-eval'

async function getTestEngine() {
  return loadSculta()
}

describe('Sculta 预设求值', () => {
  test('法兰盘预设可通过严格求值并导出 GLB', async () => {
    const engine = await getTestEngine()
    const preset = getPreset('flange')
    const result = runScultaEval(engine, {
      code: preset.code,
      focusPart: preset.focusPart,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.artifacts.glb.length).toBeGreaterThan(1000)
    const inv = pickFocusInvariants(result.parts, preset.focusPart)
    expect(inv?.watertight).toBe(true)
    expect(inv?.non_manifold_edges).toBe(0)
    expect(inv?.volume).toBeGreaterThan(0)
  })

  test('多部件装配使用场景导出', async () => {
    const engine = await getTestEngine()
    const preset = getPreset('assembly')
    const result = runScultaEval(engine, {
      code: preset.code,
      sceneExport: true,
      focusPart: preset.focusPart,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(Object.keys(result.parts).length).toBeGreaterThanOrEqual(2)
    expect(result.artifacts.glb.length).toBeGreaterThan(500)
  })

  test('所有内置预设均可求值', async () => {
    const engine = await getTestEngine()
    for (const preset of SCULTA_PRESETS) {
      const result = runScultaEval(engine, {
        code: preset.code,
        sceneExport: preset.sceneExport,
        focusPart: preset.focusPart,
      })
      expect(result.ok).toBe(true)
    }
  })
})

describe('Sculta 报错处理', () => {
  test('语法错误返回可读消息且不抛未捕获异常', async () => {
    const engine = await getTestEngine()
    const result = runScultaEval(engine, { code: 'broken = box(1,1,1) @@@' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message.toLowerCase()).toContain('unexpected')
  })
})