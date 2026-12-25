import { describe, expect, test } from 'bun:test'
import { computeEgfr, runClinicalSandbox } from './clinical-calc'

describe('临床计算公式', () => {
  test('fixture 肌酐/年龄/性别得到确定 eGFR', () => {
    const value = computeEgfr({
      creatinineMgDl: 1.2,
      age: 58,
      sex: 'female',
    })
    expect(value).toBe(52.5)
    const sandbox = runClinicalSandbox('egfr_ckd_epi', {
      creatinine_mg_dl: 1.2,
      age: 58,
      sex: 'female',
    })
    expect(sandbox.ok).toBe(true)
    if (sandbox.ok) expect(sandbox.value).toBe(52.5)
  })
})