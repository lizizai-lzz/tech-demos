export type ChartPresetId = 'bar2d' | 'lineArea' | 'pie3d' | 'coneScatter'

export type ChartParam = {
  id: string
  label: string
  min: number
  max: number
  step: number
  value: number
}

export type ChartPreset = {
  id: ChartPresetId
  title: string
  description: string
  params: ChartParam[]
  buildXml: (values: Record<string, number>) => string
}

function numSeries(count: number, prefix: string, values: Record<string, number>) {
  let pts = ''
  for (let i = 0; i < count; i++) {
    const v = values[`${prefix}${i}`] ?? 10
    pts += `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`
  }
  return pts
}

export const CHART_PRESETS: ChartPreset[] = [
  {
    id: 'bar2d',
    title: '2D 分组柱状图',
    description: 'Office 柱状图（clustered column）',
    params: [
      { id: 'v0', label: 'Q1', min: 0, max: 100, step: 1, value: 12 },
      { id: 'v1', label: 'Q2', min: 0, max: 100, step: 1, value: 28 },
      { id: 'v2', label: 'Q3', min: 0, max: 100, step: 1, value: 19 },
    ],
    buildXml: (values) => `<?xml version="1.0" encoding="UTF-8"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
  <c:chart>
    <c:plotArea>
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:ser>
          <c:idx val="0"/><c:order val="0"/>
          <c:tx><c:v>销售额</c:v></c:tx>
          <c:cat><c:strLit><c:ptCount val="3"/>
            <c:pt idx="0"><c:v>Q1</c:v></c:pt>
            <c:pt idx="1"><c:v>Q2</c:v></c:pt>
            <c:pt idx="2"><c:v>Q3</c:v></c:pt>
          </c:strLit></c:cat>
          <c:val><c:numLit><c:ptCount val="3"/>
            ${numSeries(3, 'v', values)}
          </c:numLit></c:val>
        </c:ser>
      </c:barChart>
      <c:catAx><c:axId val="1"/><c:crossAx val="2"/></c:catAx>
      <c:valAx><c:axId val="2"/><c:crossAx val="1"/></c:valAx>
    </c:plotArea>
  </c:chart>
</c:chartSpace>`,
  },
  {
    id: 'lineArea',
    title: '折线 / 面积趋势图',
    description: '同图展示折线与面积序列',
    params: [
      { id: 'l0', label: 'T1 折线', min: 0, max: 50, step: 1, value: 5 },
      { id: 'l1', label: 'T2 折线', min: 0, max: 50, step: 1, value: 12 },
      { id: 'l2', label: 'T3 折线', min: 0, max: 50, step: 1, value: 8 },
      { id: 'a0', label: 'T1 面积', min: 0, max: 50, step: 1, value: 3 },
      { id: 'a1', label: 'T2 面积', min: 0, max: 50, step: 1, value: 6 },
      { id: 'a2', label: 'T3 面积', min: 0, max: 50, step: 1, value: 4 },
    ],
    buildXml: (values) => `<?xml version="1.0"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
  <c:chart><c:plotArea>
    <c:lineChart>
      <c:ser><c:idx val="0"/><c:tx><c:v>趋势</c:v></c:tx>
        <c:cat><c:strLit><c:ptCount val="3"/>
          <c:pt idx="0"><c:v>1月</c:v></c:pt><c:pt idx="1"><c:v>2月</c:v></c:pt><c:pt idx="2"><c:v>3月</c:v></c:pt>
        </c:strLit></c:cat>
        <c:val><c:numLit><c:ptCount val="3"/>${numSeries(3, 'l', values)}</c:numLit></c:val>
      </c:ser>
    </c:lineChart>
    <c:areaChart>
      <c:ser><c:idx val="1"/><c:tx><c:v>累计</c:v></c:tx>
        <c:cat><c:strLit><c:ptCount val="3"/>
          <c:pt idx="0"><c:v>1月</c:v></c:pt><c:pt idx="1"><c:v>2月</c:v></c:pt><c:pt idx="2"><c:v>3月</c:v></c:pt>
        </c:strLit></c:cat>
        <c:val><c:numLit><c:ptCount val="3"/>${numSeries(3, 'a', values)}</c:numLit></c:val>
      </c:ser>
    </c:areaChart>
    <c:catAx><c:axId val="1"/><c:crossAx val="2"/></c:catAx>
    <c:valAx><c:axId val="2"/><c:crossAx val="1"/></c:valAx>
  </c:plotArea></c:chart>
</c:chartSpace>`,
  },
  {
    id: 'pie3d',
    title: '3D 饼图',
    description: '三维视角饼图切片',
    params: [
      { id: 'p0', label: '产品 A', min: 5, max: 80, step: 1, value: 30 },
      { id: 'p1', label: '产品 B', min: 5, max: 80, step: 1, value: 45 },
      { id: 'p2', label: '产品 C', min: 5, max: 80, step: 1, value: 25 },
      { id: 'rotX', label: '仰角', min: 0, max: 60, step: 1, value: 28 },
      { id: 'rotY', label: '旋转', min: 0, max: 80, step: 1, value: 22 },
    ],
    buildXml: (values) => `<?xml version="1.0"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
  <c:chart><c:plotArea>
    <c:pie3DChart>
      <c:view3D><c:rotX val="${values.rotX ?? 28}"/><c:rotY val="${values.rotY ?? 22}"/></c:view3D>
      <c:ser><c:idx val="0"/>
        <c:cat><c:strLit><c:ptCount val="3"/>
          <c:pt idx="0"><c:v>A</c:v></c:pt><c:pt idx="1"><c:v>B</c:v></c:pt><c:pt idx="2"><c:v>C</c:v></c:pt>
        </c:strLit></c:cat>
        <c:val><c:numLit><c:ptCount val="3"/>${numSeries(3, 'p', values)}</c:numLit></c:val>
      </c:ser>
    </c:pie3DChart>
  </c:plotArea></c:chart>
</c:chartSpace>`,
  },
  {
    id: 'coneScatter',
    title: '3D 圆锥柱 + 散点',
    description: '圆锥柱形 3D 柱图（全功能 WASM 包）',
    params: [
      { id: 'c0', label: '系列 X', min: 0, max: 60, step: 1, value: 14 },
      { id: 'c1', label: '系列 Y', min: 0, max: 60, step: 1, value: 22 },
      { id: 'c2', label: '系列 Z', min: 0, max: 60, step: 1, value: 11 },
      { id: 'sx0', label: '散点 X1', min: 1, max: 10, step: 1, value: 2 },
      { id: 'sy0', label: '散点 Y1', min: 1, max: 10, step: 1, value: 4 },
    ],
    buildXml: (values) => `<?xml version="1.0"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart">
  <c:chart><c:plotArea>
    <c:bar3DChart>
      <c:barDir val="col"/><c:grouping val="clustered"/><c:shape val="cone"/>
      <c:view3D><c:rotX val="18"/><c:rotY val="24"/></c:view3D>
      <c:ser><c:idx val="0"/>
        <c:cat><c:strLit><c:ptCount val="3"/>
          <c:pt idx="0"><c:v>α</c:v></c:pt><c:pt idx="1"><c:v>β</c:v></c:pt><c:pt idx="2"><c:v>γ</c:v></c:pt>
        </c:strLit></c:cat>
        <c:val><c:numLit><c:ptCount val="3"/>${numSeries(3, 'c', values)}</c:numLit></c:val>
      </c:ser>
    </c:bar3DChart>
    <c:scatterChart><c:scatterStyle val="lineMarker"/>
      <c:ser><c:idx val="1"/>
        <c:xVal><c:numLit><c:ptCount val="1"/><c:pt idx="0"><c:v>${values.sx0 ?? 2}</c:v></c:pt></c:numLit></c:xVal>
        <c:yVal><c:numLit><c:ptCount val="1"/><c:pt idx="0"><c:v>${values.sy0 ?? 4}</c:v></c:pt></c:numLit></c:yVal>
      </c:ser>
    </c:scatterChart>
    <c:catAx><c:axId val="1"/><c:crossAx val="2"/></c:catAx>
    <c:valAx><c:axId val="2"/><c:crossAx val="1"/></c:valAx>
  </c:plotArea></c:chart>
</c:chartSpace>`,
  },
]

export function presetParamValues(preset: ChartPreset): Record<string, number> {
  return Object.fromEntries(preset.params.map((p) => [p.id, p.value]))
}

export function applyParamEditsToXml(
  preset: ChartPreset,
  values: Record<string, number>,
  xmlOverride?: string,
) {
  if (xmlOverride?.trim()) return xmlOverride
  return preset.buildXml(values)
}