import { cn } from 'cn'
import { toArrayBuffer } from './buffer'

export { cn }

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function downloadBlob(data: Uint8Array | ArrayBuffer, filename: string) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  const url = URL.createObjectURL(new Blob([toArrayBuffer(bytes)], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}