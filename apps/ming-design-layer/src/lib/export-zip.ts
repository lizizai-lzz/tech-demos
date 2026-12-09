import { zipSync } from 'fflate'

export async function exportLayersAsZip(
  entries: { name: string; blob: Blob }[],
): Promise<Blob> {
  const files: Record<string, Uint8Array> = {}
  for (const { name, blob } of entries) {
    const buf = new Uint8Array(await blob.arrayBuffer())
    files[name] = buf
  }
  const zipped = zipSync(files, { level: 6 })
  return new Blob([zipped], { type: 'application/zip' })
}

export async function fetchLayerBlob(url: string): Promise<Blob> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`加载图层失败: ${url}`)
  return res.blob()
}