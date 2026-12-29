import { describe, expect, test } from 'bun:test'
import { loadOfficeCharts } from '@extend-ai/office-charts/full'
import { CHART_PRESETS, presetParamValues } from './chart-presets'
import { renderChartTimed } from './chart-render'

describe('chart-presets', () => {
  test('all presets render non-empty SVG via WASM', async () => {
    const renderer = await loadOfficeCharts()
    for (const preset of CHART_PRESETS) {
      const xml = preset.buildXml(presetParamValues(preset))
      const { svg, renderMs } = renderChartTimed(renderer, xml)
      expect(svg).not.toBeNull()
      expect(svg!.length).toBeGreaterThan(100)
      expect(renderMs).toBeGreaterThan(0)
    }
  })
})