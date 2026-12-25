import {
  EHR_STORE,
  type ConditionRow,
  type MedicationRow,
  type ObservationRow,
  type PatientRow,
} from '../data/ehr-store'

export type QueryResult =
  | { ok: true; rows: Record<string, unknown>[] }
  | { ok: false; error: string }

function patientsById(id: string): PatientRow[] {
  return EHR_STORE.patients.filter((p) => p.id === id)
}

/** 解析 fixture 支持的简化 FHIR 搜索串，例如 Observation?subject=Patient/demo-a&code=8867-4 */
export function runFhirQuery(search: string): QueryResult {
  const trimmed = search.trim()
  const qIndex = trimmed.indexOf('?')
  if (qIndex === -1) {
    return { ok: false, error: 'FHIR 查询需包含资源类型与 ? 参数' }
  }
  const resource = trimmed.slice(0, qIndex)
  const params = new URLSearchParams(trimmed.slice(qIndex + 1))
  const subject = params.get('subject') ?? params.get('patient')
  const patientId = subject?.replace(/^Patient\//, '') ?? ''

  if (resource === 'Patient') {
    const id = params.get('id') ?? patientId
    const rows = patientsById(id).map((p) => ({ ...p }))
    return { ok: true, rows }
  }

  if (resource === 'Condition') {
    let rows: ConditionRow[] = EHR_STORE.conditions
    if (patientId) rows = rows.filter((r) => r.patient_id === patientId)
    const code = params.get('code')
    if (code) rows = rows.filter((r) => r.code === code)
    return { ok: true, rows }
  }

  if (resource === 'Observation') {
    let rows: ObservationRow[] = EHR_STORE.observations
    if (patientId) rows = rows.filter((r) => r.patient_id === patientId)
    const code = params.get('code')
    if (code) rows = rows.filter((r) => r.code === code)
    return { ok: true, rows }
  }

  if (resource === 'MedicationStatement') {
    let rows: MedicationRow[] = EHR_STORE.medications
    if (patientId) rows = rows.filter((r) => r.patient_id === patientId)
    return { ok: true, rows }
  }

  return { ok: false, error: `不支持的 FHIR 资源类型: ${resource}` }
}

/** 解析 fixture 支持的简化 SQL（单表 WHERE，AND 等值） */
export function runSqlQuery(sql: string): QueryResult {
  const normalized = sql.replace(/\s+/g, ' ').trim()
  const match = normalized.match(
    /^SELECT\s+(.+?)\s+FROM\s+(\w+)\s+WHERE\s+(.+)$/i,
  )
  if (!match) {
    return { ok: false, error: '仅支持 SELECT ... FROM table WHERE ... 形式' }
  }

  const [, columnPart, table, wherePart] = match
  const tableKey = table.toLowerCase() as keyof typeof EHR_STORE
  const storeTable = EHR_STORE[tableKey]
  if (!Array.isArray(storeTable)) {
    return { ok: false, error: `未知表: ${table}` }
  }

  const columns =
    columnPart.trim() === '*'
      ? null
      : columnPart.split(',').map((c) => c.trim().toLowerCase())

  const predicates = wherePart.split(/\s+AND\s+/i).map((clause) => {
    const m = clause.match(/^(\w+)\s*=\s*'([^']*)'$/i)
    if (!m) throw new Error(`无法解析条件: ${clause}`)
    return { key: m[1].toLowerCase(), value: m[2] }
  })

  try {
    let rows = storeTable as Record<string, unknown>[]
    for (const pred of predicates) {
      rows = rows.filter((row) => String(row[pred.key] ?? row[pred.key]) === pred.value)
    }

    if (columns) {
      rows = rows.map((row) => {
        const picked: Record<string, unknown> = {}
        for (const col of columns) {
          const key = Object.keys(row).find((k) => k.toLowerCase() === col)
          if (key) picked[key] = row[key]
        }
        return picked
      })
    }

    return { ok: true, rows }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export function formatQueryResult(result: QueryResult): string {
  if (!result.ok) return JSON.stringify({ error: result.error }, null, 2)
  return JSON.stringify(result.rows, null, 2)
}