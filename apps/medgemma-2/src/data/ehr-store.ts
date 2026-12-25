/** 合成模拟 EHR — 仅用于本 demo，非真实病历 */
export type PatientRow = {
  id: string
  name: string
  age: number
  sex: 'male' | 'female'
}

export type ConditionRow = {
  patient_id: string
  code: string
  display: string
  onset: string
}

export type ObservationRow = {
  patient_id: string
  code: string
  display: string
  value: number
  unit: string
  effective_date: string
}

export type MedicationRow = {
  patient_id: string
  name: string
  dose: string
}

export const EHR_STORE = {
  patients: [
    { id: 'demo-a', name: '演示患者 A（合成）', age: 62, sex: 'male' as const },
    { id: 'demo-b', name: '演示患者 B（合成）', age: 58, sex: 'female' as const },
    { id: 'demo-c', name: '演示患者 C（合成）', age: 54, sex: 'female' as const },
  ],
  conditions: [
    {
      patient_id: 'demo-a',
      code: 'I20.9',
      display: '慢性稳定性心绞痛（示意）',
      onset: '2019-03',
    },
    {
      patient_id: 'demo-a',
      code: 'E11.9',
      display: '2 型糖尿病（示意）',
      onset: '2015-08',
    },
    {
      patient_id: 'demo-b',
      code: 'N18.3',
      display: '慢性肾病 3 期（示意）',
      onset: '2021-01',
    },
    {
      patient_id: 'demo-c',
      code: 'I10',
      display: '原发性高血压（示意）',
      onset: '2017-06',
    },
  ],
  observations: [
    {
      patient_id: 'demo-a',
      code: '8867-4',
      display: '心脏肌钙蛋白 I',
      value: 0.08,
      unit: 'ng/mL',
      effective_date: '2026-12-01',
    },
    {
      patient_id: 'demo-a',
      code: '8480-6',
      display: '收缩压',
      value: 148,
      unit: 'mmHg',
      effective_date: '2026-12-01',
    },
    {
      patient_id: 'demo-b',
      code: '2160-0',
      display: '血清肌酐',
      value: 1.2,
      unit: 'mg/dL',
      effective_date: '2026-12-02',
    },
    {
      patient_id: 'demo-b',
      code: '8310-5',
      display: '体重',
      value: 68,
      unit: 'kg',
      effective_date: '2026-12-02',
    },
    {
      patient_id: 'demo-b',
      code: '8302-2',
      display: '身高',
      value: 162,
      unit: 'cm',
      effective_date: '2026-12-02',
    },
    {
      patient_id: 'demo-c',
      code: '8480-6',
      display: '收缩压',
      value: 152,
      unit: 'mmHg',
      effective_date: '2026-12-03',
    },
    {
      patient_id: 'demo-c',
      code: '8462-4',
      display: '舒张压',
      value: 96,
      unit: 'mmHg',
      effective_date: '2026-12-03',
    },
  ],
  medications: [
    { patient_id: 'demo-a', name: '阿司匹林（示意）', dose: '100 mg qd' },
    { patient_id: 'demo-a', name: '二甲双胍（示意）', dose: '500 mg bid' },
    { patient_id: 'demo-c', name: '氨氯地平（示意）', dose: '5 mg qd' },
  ],
} satisfies {
  patients: PatientRow[]
  conditions: ConditionRow[]
  observations: ObservationRow[]
  medications: MedicationRow[]
}