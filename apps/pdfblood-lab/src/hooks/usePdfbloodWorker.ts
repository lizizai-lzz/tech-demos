import { useCallback, useEffect, useRef, useState } from 'react'
import type { WorkerRequest, WorkerRequestBody, WorkerResponse } from '../lib/worker-messages'

const WORKER_URL = '/pdfblood-lab.worker.mjs'
import { isWorkerError } from '../lib/worker-messages'

let idSeq = 0

export function usePdfbloodWorker() {
  const workerRef = useRef<Worker | null>(null)
  const pendingRef = useRef(new Map<string, (r: WorkerResponse) => void>())
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const worker = new Worker(WORKER_URL, { type: 'module', name: 'pdfblood' })
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data
      pendingRef.current.get(data.id)?.(data)
      pendingRef.current.delete(data.id)
      if (pendingRef.current.size === 0) setBusy(false)
    }
    worker.onerror = () => {
      for (const [, resolve] of pendingRef.current) {
        resolve({ id: 'fatal', ok: false, error: 'Worker 启动失败，请刷新页面。' })
      }
      pendingRef.current.clear()
      setBusy(false)
    }
    workerRef.current = worker
    setReady(true)
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  const send = useCallback((request: WorkerRequestBody) => {
    return new Promise<WorkerResponse>((resolve) => {
      const worker = workerRef.current
      if (!worker) {
        resolve({ id: 'none', ok: false, error: 'Worker 未就绪' })
        return
      }
      const id = `req-${++idSeq}`
      pendingRef.current.set(id, resolve)
      setBusy(true)
      worker.postMessage({ ...request, id } as WorkerRequest)
    })
  }, [])

  return { ready, busy, send, isWorkerError }
}