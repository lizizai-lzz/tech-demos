/** 将 WASM 导出的 Uint8Array 转为独立的 ArrayBuffer（供 Blob / URL 使用） */
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}