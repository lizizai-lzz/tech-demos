import type { TableRow } from './tables'

export type WorkerRequestBody =
  | { type: 'readSample' }
  | { type: 'readPdf'; bytes: ArrayBuffer; name: string }
  | { type: 'fromHtml'; html: string }
  | { type: 'rotate'; bytes: ArrayBuffer; by: 90 | 180 | 270 }
  | { type: 'selectPages'; bytes: ArrayBuffer; keep: string }
  | { type: 'merge'; parts: ArrayBuffer[] }

export type WorkerRequest = WorkerRequestBody & { id: string }

export type ExtractedImage = {
  page: number
  format: string
  width: number
  height: number
  data: ArrayBuffer
}

export type LinkItem = {
  page?: number
  uri?: string
  text?: string
  [key: string]: unknown
}

export type ReadResult = {
  id: string
  ok: true
  kind: 'read'
  ms: number
  name: string
  pageCount: number
  sizeBytes: number
  markdown: string
  tables: { page: number; index: number; rows: TableRow }[]
  links: LinkItem[]
  images: ExtractedImage[]
  preview: ImageBitmap | null
  pdfBytes: ArrayBuffer
}

export type HtmlResult = {
  id: string
  ok: true
  kind: 'fromHtml'
  ms: number
  sizeBytes: number
  warnings: string[]
  pdfBytes: ArrayBuffer
}

export type OpsResult = {
  id: string
  ok: true
  kind: 'rotate' | 'selectPages' | 'merge'
  ms: number
  pageCount: number
  sizeBytes: number
  pdfBytes: ArrayBuffer
}

export type WorkerError = {
  id: string
  ok: false
  error: string
}

export type WorkerResponse = ReadResult | HtmlResult | OpsResult | WorkerError

export function isWorkerError(r: WorkerResponse): r is WorkerError {
  return !r.ok
}