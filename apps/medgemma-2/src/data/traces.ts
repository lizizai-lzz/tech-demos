export type ModelId = 'e4b' | 'moe26b'

export type TraceStep =
  | { kind: 'thought'; text: string }
  | {
      kind: 'tool_call'
      tool: 'fhir_search' | 'sql_query' | 'clinical_sandbox'
      label: string
      args: Record<string, string>
      code?: string
    }
  | {
      kind: 'tool_result'
      tool: 'fhir_search' | 'sql_query' | 'clinical_sandbox'
      /** 若为空则由运行器根据上一条 tool_call 现场执行 fixture */
      payload?: string
    }
  | {
      kind: 'answer'
      text: string
      citationIds?: string[]
    }

const EHR_E4B: TraceStep[] = [
  {
    kind: 'thought',
    text: '用户给出胸痛主诉与示意影像。我需要从模拟 EHR 拉取肌钙蛋白与既往诊断，再综合回答（预计算轨迹）。',
  },
  {
    kind: 'tool_call',
    tool: 'fhir_search',
    label: 'FHIR 检索检验',
    args: {
      query: 'Observation?subject=Patient/demo-a&code=8867-4',
    },
  },
  { kind: 'tool_result', tool: 'fhir_search' },
  {
    kind: 'tool_call',
    tool: 'sql_query',
    label: 'SQL 检索诊断与用药',
    args: {
      sql: "SELECT display, code FROM conditions WHERE patient_id = 'demo-a'",
    },
  },
  { kind: 'tool_result', tool: 'sql_query' },
  {
    kind: 'thought',
    text: '肌钙蛋白仍在低位，结合稳定性心绞痛与当前用药，倾向非急性心肌梗死范畴（教育推演）。',
  },
  {
    kind: 'answer',
    text: '根据模拟 EHR：肌钙蛋白 I 0.08 ng/mL；存在慢性稳定性心绞痛与 2 型糖尿病记录；正在服用阿司匹林与二甲双胍（均为示意）。建议结合临床情境继续观察——本回答来自空跑轨迹，不是诊疗意见。',
  },
]

const EHR_MOE: TraceStep[] = [
  {
    kind: 'thought',
    text: '多模态输入含示意胸廓示意图与主诉。先结构化检索 FHIR Observation，再以 SQL 交叉验证诊断表与用药表，降低遗漏（预计算轨迹，26B MoE 风格）。',
  },
  {
    kind: 'thought',
    text: '计划：① 肌钙蛋白 ② 条件/用药列表 ③ 汇总时间线供开发者核对工具编排。',
  },
  {
    kind: 'tool_call',
    tool: 'fhir_search',
    label: 'FHIR Observation',
    args: {
      query: 'Observation?subject=Patient/demo-a&code=8867-4',
    },
  },
  { kind: 'tool_result', tool: 'fhir_search' },
  {
    kind: 'tool_call',
    tool: 'sql_query',
    label: 'SQL conditions',
    args: {
      sql: "SELECT display, code FROM conditions WHERE patient_id = 'demo-a'",
    },
  },
  { kind: 'tool_result', tool: 'sql_query' },
  {
    kind: 'tool_call',
    tool: 'sql_query',
    label: 'SQL medications',
    args: {
      sql: "SELECT name, dose FROM medications WHERE patient_id = 'demo-a'",
    },
  },
  { kind: 'tool_result', tool: 'sql_query' },
  {
    kind: 'answer',
    text: '【预计算 · 26B MoE】模拟 EHR 显示：肌钙蛋白 0.08 ng/mL；诊断含 I20.9 稳定性心绞痛、E11.9 糖尿病；用药含阿司匹林 100 mg qd、二甲双胍 500 mg bid。本工作台未加载 MedGemma 权重，结果仅供演示工具链路。',
  },
]

const CALC_E4B: TraceStep[] = [
  {
    kind: 'thought',
    text: '从病例抽取肌酐、年龄、性别，生成 CKD-EPI Python 片段并在沙箱执行（fixture）。',
  },
  {
    kind: 'tool_call',
    tool: 'clinical_sandbox',
    label: '执行 eGFR 公式',
    args: {
      formula: 'egfr_ckd_epi',
      creatinine_mg_dl: '1.2',
      age: '58',
      sex: 'female',
    },
    code: `def egfr_ckd_epi(cr, age, sex):
    k = 0.7 if sex == "female" else 0.9
  ...
result = egfr_ckd_epi(1.2, 58, "female")`,
  },
  { kind: 'tool_result', tool: 'clinical_sandbox' },
  {
    kind: 'answer',
    text: '演示患者 B（合成）估算 eGFR 约为 52.5 mL/min/1.73m²（CKD-EPI，沙箱确定性计算）。仅供开发者查看代码+数值链路。',
  },
]

const CALC_MOE: TraceStep[] = [
  {
    kind: 'thought',
    text: '26B MoE 轨迹：先复述检验来源（模拟 EHR 肌酐 1.2 mg/dL），再生成带注释的 Python，并在本地 runner 校验。',
  },
  {
    kind: 'tool_call',
    tool: 'clinical_sandbox',
    label: 'CKD-EPI 沙箱',
    args: {
      formula: 'egfr_ckd_epi',
      creatinine_mg_dl: '1.2',
      age: '58',
      sex: 'female',
    },
    code: `# 预计算生成的示意代码（未连接真实模型）
# 输入来自 fixture 观测值
creatinine_mg_dl = 1.2
age = 58
sex = "female"
# ... CKD-EPI 2021 ...
print(run_egfr(creatinine_mg_dl, age, sex))`,
  },
  { kind: 'tool_result', tool: 'clinical_sandbox' },
  {
    kind: 'thought',
    text: '将数值与 CKD 分期对照属于下游逻辑，本 demo 仅展示计算工具返回。',
  },
  {
    kind: 'answer',
    text: '【26B MoE 预计算】eGFR ≈ 52.5 mL/min/1.73m²。代码与输入均在右侧面板可核对；非医疗建议。',
  },
]

const CITE_E4B: TraceStep[] = [
  {
    kind: 'thought',
    text: '问题关于血压目标。我应仅依据提供的合成摘录作答，并给出可点击引用。',
  },
  {
    kind: 'answer',
    text: '对多数成年人，建议诊室血压控制在收缩压 140 mmHg、舒张压 90 mmHg 以下【c1】。演示患者当前 152/96 mmHg（示意），需个体化评估。',
    citationIds: ['c1'],
  },
]

const CITE_MOE: TraceStep[] = [
  {
    kind: 'thought',
    text: '26B MoE：核对摘录中一般目标与合并症目标两段，再组织回答。',
  },
  {
    kind: 'thought',
    text: '引用需覆盖一般人群目标，并提及糖尿病/肾病时可更严【c2】。',
  },
  {
    kind: 'answer',
    text: '一般高血压患者的控制目标为收缩压 <140 mmHg、舒张压 <90 mmHg【c1】。若合并糖尿病或慢性肾病，可考虑更严的收缩压目标（如 <130 mmHg）【c2】。请结合合成病例数据理解引用跳转——非真实指南替代。',
    citationIds: ['c1', 'c2'],
  },
]

export const TRACE_MANIFEST: Record<string, Record<ModelId, TraceStep[]>> = {
  'case-ehr': { e4b: EHR_E4B, moe26b: EHR_MOE },
  'case-calc': { e4b: CALC_E4B, moe26b: CALC_MOE },
  'case-cite': { e4b: CITE_E4B, moe26b: CITE_MOE },
}