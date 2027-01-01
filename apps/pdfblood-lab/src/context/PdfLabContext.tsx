import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { toArrayBuffer } from '../lib/buffer'
import type { ReadResult } from '../lib/worker-messages'
import { usePdfbloodWorker } from '../hooks/usePdfbloodWorker'

export type PdfDocument = {
  name: string
  bytes: Uint8Array
  pageCount: number
  sizeBytes: number
}

type PdfLabContextValue = {
  workerReady: boolean
  workerBusy: boolean
  send: ReturnType<typeof usePdfbloodWorker>['send']
  document: PdfDocument | null
  readResult: ReadResult | null
  lastHtmlPdf: Uint8Array | null
  error: string | null
  loadSample: () => Promise<void>
  loadFile: (file: File) => Promise<void>
  loadBytes: (bytes: Uint8Array, name: string) => Promise<void>
  setFromReadResult: (result: ReadResult) => void
  setLastHtmlPdf: (bytes: Uint8Array) => void
  setActiveTab: (tab: 'read' | 'html' | 'ops') => void
  activeTab: 'read' | 'html' | 'ops'
  clearError: () => void
}

const PdfLabContext = createContext<PdfLabContextValue | null>(null)

export function PdfLabProvider({ children }: { children: ReactNode }) {
  const { ready, busy, send, isWorkerError } = usePdfbloodWorker()
  const [document, setDocument] = useState<PdfDocument | null>(null)
  const [readResult, setReadResult] = useState<ReadResult | null>(null)
  const [lastHtmlPdf, setLastHtmlPdf] = useState<Uint8Array | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'read' | 'html' | 'ops'>('read')

  const applyRead = useCallback((result: ReadResult) => {
    const bytes = new Uint8Array(result.pdfBytes)
    setReadResult(result)
    setDocument({
      name: result.name,
      bytes,
      pageCount: result.pageCount,
      sizeBytes: result.sizeBytes,
    })
  }, [])

  const loadSample = useCallback(async () => {
    setError(null)
    const res = await send({ type: 'readSample' })
    if (isWorkerError(res)) {
      setError(res.error)
      return
    }
    if (res.kind === 'read') applyRead(res)
  }, [send, isWorkerError, applyRead])

  const loadBytes = useCallback(
    async (bytes: Uint8Array, name: string) => {
      setError(null)
      const res = await send({ type: 'readPdf', bytes: toArrayBuffer(bytes), name })
      if (isWorkerError(res)) {
        setError(res.error)
        return
      }
      if (res.kind === 'read') applyRead(res)
    },
    [send, isWorkerError, applyRead],
  )

  const loadFile = useCallback(
    async (file: File) => {
      const buf = await file.arrayBuffer()
      await loadBytes(new Uint8Array(buf), file.name)
    },
    [loadBytes],
  )

  const value = useMemo(
    () => ({
      workerReady: ready,
      workerBusy: busy,
      send,
      document,
      readResult,
      lastHtmlPdf,
      error,
      loadSample,
      loadFile,
      loadBytes,
      setFromReadResult: applyRead,
      setLastHtmlPdf,
      setActiveTab,
      activeTab,
      clearError: () => setError(null),
    }),
    [
      ready,
      busy,
      send,
      document,
      readResult,
      lastHtmlPdf,
      error,
      loadSample,
      loadFile,
      loadBytes,
      applyRead,
      activeTab,
    ],
  )

  return <PdfLabContext.Provider value={value}>{children}</PdfLabContext.Provider>
}

export function usePdfLab() {
  const ctx = useContext(PdfLabContext)
  if (!ctx) throw new Error('usePdfLab 必须在 PdfLabProvider 内使用')
  return ctx
}