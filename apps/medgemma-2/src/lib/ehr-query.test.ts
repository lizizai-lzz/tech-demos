import { describe, expect, test } from 'bun:test'
import { runFhirQuery, runSqlQuery } from './ehr-query'

describe('模拟 EHR 查询', () => {
  test('FHIR Observation 按患者与 LOINC 过滤', () => {
    const result = runFhirQuery('Observation?subject=Patient/demo-a&code=8867-4')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.rows).toHaveLength(1)
      expect(result.rows[0]?.display).toBe('心脏肌钙蛋白 I')
      expect(result.rows[0]?.value).toBe(0.08)
    }
  })

  test('SQL 查询 conditions 表', () => {
    const sql =
      "SELECT display, code FROM conditions WHERE patient_id = 'demo-a'"
    const result = runSqlQuery(sql)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.rows.length).toBeGreaterThanOrEqual(2)
      expect(result.rows.some((r) => r.code === 'I20.9')).toBe(true)
    }
  })
})