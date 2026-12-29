export type CasePath = 'ehr' | 'calc' | 'citation'

export type DemoCase = {
  id: string
  title: string
  path: CasePath
  patientLabel: string
  chiefComplaint: string
  schematic: 'chest' | 'renal' | 'hypertension'
  ehrPatientId?: string
  guidelineId?: string
}

export const DEMO_CASES: DemoCase[] = [
  {
    id: 'case-ehr',
    title: '病历检索路径',
    path: 'ehr',
    patientLabel: '演示患者 A（合成）',
    chiefComplaint: '活动后胸闷胸痛 2 小时（示意主诉，非真实个案）',
    schematic: 'chest',
    ehrPatientId: 'demo-a',
  },
  {
    id: 'case-calc',
    title: '临床计算路径',
    path: 'calc',
    patientLabel: '演示患者 B（合成）',
    chiefComplaint: '复诊慢性肾病，需估算肾小球滤过率（示意）',
    schematic: 'renal',
    ehrPatientId: 'demo-b',
  },
  {
    id: 'case-cite',
    title: '依据引用路径',
    path: 'citation',
    patientLabel: '演示患者 C（合成）',
    chiefComplaint: '血压控制不佳，询问目标值（示意）',
    schematic: 'hypertension',
    ehrPatientId: 'demo-c',
    guidelineId: 'htn-demo',
  },
]