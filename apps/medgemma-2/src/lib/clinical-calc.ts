/** 2021 CKD-EPI creatinine equation（教育 demo 用固定公式，非诊疗建议） */
export type EgfrInput = {
  creatinineMgDl: number
  age: number
  sex: 'male' | 'female'
}

export function computeEgfr(input: EgfrInput): number {
  const { creatinineMgDl, age, sex } = input
  const kappa = sex === 'female' ? 0.7 : 0.9
  const alpha = sex === 'female' ? -0.241 : -0.302
  const sexFactor = sex === 'female' ? 1.012 : 1
  const ratio = creatinineMgDl / kappa
  const termMin = Math.min(ratio, 1) ** alpha
  const termMax = Math.max(ratio, 1) ** -1.2
  const egfr = 142 * termMin * termMax * 0.9938 ** age * sexFactor
  return Math.round(egfr * 10) / 10
}

export function computeBmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100
  return Math.round((weightKg / (m * m)) * 10) / 10
}

export type SandboxResult =
  | { ok: true; value: number; label: string }
  | { ok: false; error: string }

/** 演示沙箱：仅允许预置公式 id */
export function runClinicalSandbox(
  formulaId: 'egfr_ckd_epi' | 'bmi',
  inputs: Record<string, number | string>,
): SandboxResult {
  if (formulaId === 'egfr_ckd_epi') {
    const creatinine = Number(inputs.creatinine_mg_dl)
    const age = Number(inputs.age)
    const sex = inputs.sex === 'male' || inputs.sex === 'female' ? inputs.sex : null
    if (!sex || Number.isNaN(creatinine) || Number.isNaN(age)) {
      return { ok: false, error: 'eGFR 需要 creatinine_mg_dl、age、sex' }
    }
    const value = computeEgfr({ creatinineMgDl: creatinine, age, sex })
    return { ok: true, value, label: 'eGFR (mL/min/1.73m²)' }
  }
  if (formulaId === 'bmi') {
    const weight = Number(inputs.weight_kg)
    const height = Number(inputs.height_cm)
    if (Number.isNaN(weight) || Number.isNaN(height)) {
      return { ok: false, error: 'BMI 需要 weight_kg、height_cm' }
    }
    return { ok: true, value: computeBmi(weight, height), label: 'BMI (kg/m²)' }
  }
  return { ok: false, error: `未知公式: ${formulaId}` }
}