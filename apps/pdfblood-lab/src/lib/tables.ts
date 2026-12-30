export type TableRow = (string | null)[][]

export function tableToMarkdown(table: TableRow): string {
  if (table.length === 0) return ''
  const clean = table.map((row) => row.map((c) => (c ?? '').replace(/\|/g, '\\|')))
  const header = clean[0] ?? []
  const sep = header.map(() => '---')
  const body = clean.slice(1)
  return [header.join(' | '), sep.join(' | '), ...body.map((r) => r.join(' | '))].join('\n')
}

export function tableToCsv(table: TableRow): string {
  const escape = (cell: string | null) => {
    const s = cell ?? ''
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  return table.map((row) => row.map(escape).join(',')).join('\n')
}

export function tablesToMarkdown(tables: { page: number; index: number; rows: TableRow }[]): string {
  return tables
    .map((t) => `<!-- page ${t.page} table ${t.index + 1} -->\n${tableToMarkdown(t.rows)}`)
    .join('\n\n')
    .trim()
}

export function tablesToCsv(tables: { page: number; index: number; rows: TableRow }[]): string {
  return tables
    .map((t, i) => {
      const block = tableToCsv(t.rows)
      return tables.length > 1 ? `# page ${t.page} table ${i + 1}\n${block}` : block
    })
    .join('\n\n')
    .trim()
}

export function tablesToJson(tables: { page: number; index: number; rows: TableRow }[]): string {
  return JSON.stringify(
    tables.map((t) => ({ page: t.page, index: t.index, rows: t.rows })),
    null,
    2,
  )
}