import type { Pages } from '@extend-ai/pages'

export type DocParagraphNode = {
  blockId?: string
  type: 'paragraph'
  children: Array<{ type: string; text?: string }>
  sourceXml?: string
}

export type DocModel = {
  nodes: Array<DocParagraphNode | Record<string, unknown>>
  metadata?: Record<string, unknown>
}

export type WordParseResult = {
  parseMs: number
  model: DocModel
  packageRef: unknown
  bundle: Record<string, unknown>
  html: string
  blockStats: Record<string, number>
}

export function countBlockTypes(blocks: Array<{ type?: string }> | undefined) {
  const stats: Record<string, number> = {}
  for (const block of blocks ?? []) {
    const key = block.type ?? 'unknown'
    stats[key] = (stats[key] ?? 0) + 1
  }
  return stats
}

export function listEditableParagraphs(model: DocModel): DocParagraphNode[] {
  const out: DocParagraphNode[] = []
  const walk = (nodes: DocModel['nodes']) => {
    for (const node of nodes) {
      if (node.type === 'paragraph') {
        out.push(node as DocParagraphNode)
      } else if (node.type === 'table' && Array.isArray((node as { rows?: unknown[] }).rows)) {
        for (const row of (node as { rows: Array<{ cells?: Array<{ nodes?: DocModel['nodes'] }> }> })
          .rows) {
          for (const cell of row.cells ?? []) {
            walk(cell.nodes ?? [])
          }
        }
      }
    }
  }
  walk(model.nodes)
  return out
}

export function setParagraphText(node: DocParagraphNode, text: string) {
  const child = node.children?.find((c) => c.type === 'text')
  if (child) {
    child.text = text
  } else if (node.children?.length) {
    node.children[0].text = text
  } else {
    node.children = [{ type: 'text', text }]
  }
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  node.sourceXml = `<w:p><w:r><w:t>${escaped}</w:t></w:r></w:p>`
}

export function parseWordBytes(pages: Pages, bytes: Uint8Array): WordParseResult {
  const t0 = performance.now()
  const built = pages.build_doc_model_from_bytes(bytes) as {
    model: DocModel
    package: unknown
  }
  const parseMs = performance.now() - t0

  const bundle = JSON.parse(
    pages.parse_document_bundle_wasm(bytes, JSON.stringify({ includeComments: true })),
  ) as Record<string, unknown>

  const blocks = bundle.blocks as Array<{ type?: string }> | undefined
  const exported = JSON.parse(
    pages.export_document_wasm(
      JSON.stringify({
        blocks: bundle.blocks,
        assets: bundle.assets ?? {},
      }),
    ),
  ) as { content?: string }

  return {
    parseMs,
    model: built.model,
    packageRef: built.package,
    bundle,
    html: exported.content ?? '',
    blockStats: countBlockTypes(blocks),
  }
}

export function serializeWordDocx(pages: Pages, model: DocModel, packageRef: unknown) {
  return pages.serialize_docx_wasm(model, packageRef)
}

export function verifyParagraphText(pages: Pages, bytes: Uint8Array, needle: string) {
  const { model } = pages.build_doc_model_from_bytes(bytes) as { model: DocModel }
  return listEditableParagraphs(model).some((p) =>
    p.children?.some((c) => c.text?.includes(needle)),
  )
}

/** 从已编辑的 model 重新提取 blocks 并生成 HTML 预览 */
export function exportHtmlFromModel(
  pages: Pages,
  model: DocModel,
  assets: Record<string, unknown> = {},
) {
  const extracted = JSON.parse(pages.extract_document_blocks_wasm(JSON.stringify(model))) as {
    blocks?: unknown[]
  }
  const exported = JSON.parse(
    pages.export_document_wasm(
      JSON.stringify({
        blocks: extracted.blocks ?? [],
        assets,
      }),
    ),
  ) as { content?: string }
  return {
    blocks: extracted.blocks,
    html: exported.content ?? '',
  }
}