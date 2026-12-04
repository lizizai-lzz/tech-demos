export type CitationAnchor = {
  id: string
  start: number
  end: number
  label: string
}

export type GuidelineDoc = {
  id: string
  title: string
  /** 纯文本摘录（合成教育用途） */
  passage: string
  anchors: CitationAnchor[]
}

export const GUIDELINES: GuidelineDoc[] = [
  {
    id: 'htn-demo',
    title: '高血压管理要点摘录（合成教育文本，非临床指南原文）',
    passage: `对于多数成年高血压患者，建议将诊室收缩压控制在 140 mmHg 以下，舒张压控制在 90 mmHg 以下。合并糖尿病或慢性肾病时，更严格的目标（如收缩压 < 130 mmHg）可在个体化评估后考虑。生活方式干预（限盐、规律运动、体重管理）应作为基础治疗。若单药控制不足，可采用不同机制的药物联合治疗，并定期监测血压与不良反应。`,
    anchors: [
      { id: 'c1', start: 18, end: 52, label: '一般血压目标' },
      { id: 'c2', start: 53, end: 95, label: '合并症更严目标' },
      { id: 'c3', start: 96, end: 128, label: '生活方式干预' },
      { id: 'c4', start: 129, end: 163, label: '联合用药与监测' },
    ],
  },
]

export function getGuideline(id: string): GuidelineDoc | undefined {
  return GUIDELINES.find((g) => g.id === id)
}

/** 将引用 id 映射到摘录中的字符区间 */
export function resolveCitationAnchor(
  doc: GuidelineDoc,
  citationId: string,
): CitationAnchor | undefined {
  return doc.anchors.find((a) => a.id === citationId)
}

/** 校验偏移是否覆盖预期子串 */
export function passageSlice(doc: GuidelineDoc, anchor: CitationAnchor): string {
  return doc.passage.slice(anchor.start, anchor.end)
}