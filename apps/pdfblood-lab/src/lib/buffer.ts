/** 拷贝为独立 ArrayBuffer，便于 postMessage 与 Blob 构造（规避 SharedArrayBuffer 类型）。 */
export function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength)
  copy.set(view)
  return copy.buffer
}