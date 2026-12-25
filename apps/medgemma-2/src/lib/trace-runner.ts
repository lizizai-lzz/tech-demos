import type { TraceStep } from '@/data/traces'
import { formatQueryResult, runFhirQuery, runSqlQuery } from '@/lib/ehr-query'
import { runClinicalSandbox } from '@/lib/clinical-calc'

export function executeToolStep(
  step: Extract<TraceStep, { kind: 'tool_call' }>,
): string {
  if (step.tool === 'fhir_search') {
    const query = step.args.query ?? ''
    return formatQueryResult(runFhirQuery(query))
  }
  if (step.tool === 'sql_query') {
    const sql = step.args.sql ?? ''
    return formatQueryResult(runSqlQuery(sql))
  }
  if (step.tool === 'clinical_sandbox') {
    const formula = step.args.formula as 'egfr_ckd_epi' | 'bmi'
    const result = runClinicalSandbox(formula, step.args)
    if (!result.ok) return JSON.stringify({ error: result.error }, null, 2)
    return JSON.stringify(
      {
        label: result.label,
        value: result.value,
        inputs: step.args,
      },
      null,
      2,
    )
  }
  return JSON.stringify({ error: '未知工具' })
}

export function resolveToolResult(
  call: Extract<TraceStep, { kind: 'tool_call' }>,
  resultStep: Extract<TraceStep, { kind: 'tool_result' }>,
): string {
  if (resultStep.payload) return resultStep.payload
  return executeToolStep(call)
}