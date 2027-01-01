/// <reference types="vite/client" />

declare module '/pdfblood/browser.mjs' {
  export function open(
    source: ArrayBuffer | Uint8Array,
    options?: Record<string, unknown>,
  ): Promise<{
    pageCount: number
    extractMarkdown(): Promise<string>
    links(): Promise<unknown[]>
    page(n: number): {
      size(): Promise<{ width: number; height: number }>
      extractWords(): Promise<
        { text: string; x0: number; x1: number; top: number; bottom: number }[]
      >
      extractTables(): Promise<(string | null)[][]>
    }
    close(): Promise<void>
    [Symbol.asyncIterator](): AsyncIterable<{
      pageNumber: number
      extractTables(): Promise<(string | null)[][]>
    }>
  }>
  export function extractImages(
    source: Uint8Array,
    options?: Record<string, unknown>,
  ): Promise<
    {
      page?: number
      format?: string
      width: number
      height: number
      data?: Uint8Array
      places: { box: [number, number, number, number] }[]
    }[]
  >
  export function fromHtml(
    html: string,
    options?: Record<string, unknown>,
  ): Promise<Uint8Array>
  export function merge(
    sources: Uint8Array[],
    options?: Record<string, unknown>,
  ): Promise<Uint8Array>
  export function rotate(
    source: Uint8Array,
    by: number,
    options?: Record<string, unknown>,
  ): Promise<Uint8Array>
  export function selectPages(
    source: Uint8Array,
    options: Record<string, unknown>,
  ): Promise<Uint8Array>
  export class PasswordError extends Error {}
}