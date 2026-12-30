import { describe, expect, test } from 'bun:test'
import { isWorkerError, type WorkerResponse } from './worker-messages'

describe('worker message guards', () => {
  test('isWorkerError', () => {
    const ok: WorkerResponse = {
      id: '1',
      ok: true,
      kind: 'fromHtml',
      ms: 1,
      sizeBytes: 10,
      warnings: [],
      pdfBytes: new ArrayBuffer(10),
    }
    const err: WorkerResponse = { id: '2', ok: false, error: 'x' }
    expect(isWorkerError(ok)).toBe(false)
    expect(isWorkerError(err)).toBe(true)
  })
})