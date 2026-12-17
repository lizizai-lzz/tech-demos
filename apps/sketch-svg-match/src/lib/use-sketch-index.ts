import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createIndex,
  deserializeIndex,
  mergeIndexes,
  serializeIndex,
  type SketchAlgorithm,
  type SketchIndex,
} from 'sketch-svg-match'
import { LUCIDE, TABLER } from './icon-sets'

export interface IndexStats {
  iconCount: number
  skm1Bytes: number
  buildMs: number
  deserializeMs: number
}

export function useSketchIndex(
  algorithm: SketchAlgorithm,
  mergeTabler: boolean,
) {
  const [index, setIndex] = useState<SketchIndex | null>(null)
  const [stats, setStats] = useState<IndexStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const rebuild = useCallback(() => {
    setLoading(true)
    setError(null)
    const t0 = performance.now()
    try {
      const lucideIndex = createIndex(LUCIDE, {
        algorithm,
        includePrefix: true,
        extractContours: true,
      })
      const combined = mergeTabler
        ? mergeIndexes([lucideIndex, createIndex(TABLER, {
            algorithm,
            includePrefix: true,
            extractContours: true,
          })])
        : lucideIndex
      const buildMs = performance.now() - t0

      const buffer = serializeIndex(combined)
      const t1 = performance.now()
      const restored = deserializeIndex(buffer)
      const deserializeMs = performance.now() - t1

      setIndex(restored)
      setStats({
        iconCount: restored.ids.length,
        skm1Bytes: buffer.byteLength,
        buildMs,
        deserializeMs,
      })
    }
    catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setIndex(null)
      setStats(null)
    }
    finally {
      setLoading(false)
    }
  }, [algorithm, mergeTabler])

  useEffect(() => {
    rebuild()
  }, [rebuild])

  return useMemo(() => ({
    index,
    stats,
    loading,
    error,
    rebuild,
  }), [index, stats, loading, error, rebuild])
}