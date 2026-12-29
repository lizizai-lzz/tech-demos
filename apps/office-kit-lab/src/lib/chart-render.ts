import type { OfficeCharts } from '@extend-ai/office-charts'

export function renderChartTimed(
  renderer: OfficeCharts,
  xml: string,
  options?: { width?: number; height?: number },
) {
  const t0 = performance.now()
  const svg = renderer.renderChart(xml, {
    width: options?.width ?? 720,
    height: options?.height ?? 400,
  })
  const renderMs = performance.now() - t0
  return { svg, renderMs }
}