import { useCallback, useEffect, useRef, useState } from 'react'
import { assetUrl } from '@/data/samples'
import type { LayerDef, SampleManifest } from '@/data/types'

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`无法加载: ${url}`))
    img.src = url
  })
}

export function useLayerCompositor(
  sample: SampleManifest,
  visibility: Record<string, boolean>,
  orderedLayers: LayerDef[],
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cacheRef = useRef<Map<string, HTMLImageElement>>(new Map())

  const composite = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = sample.width
    canvas.height = sample.height
    ctx.clearRect(0, 0, sample.width, sample.height)

    try {
      for (const layer of orderedLayers) {
        if (!visibility[layer.id]) continue
        const url = assetUrl(sample.id, layer.file)
        let img = cacheRef.current.get(url)
        if (!img) {
          img = await loadImage(url)
          cacheRef.current.set(url, img)
        }
        ctx.drawImage(img, 0, 0)
      }
      setReady(true)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : '合成失败')
    }
  }, [orderedLayers, sample.height, sample.id, sample.width, visibility])

  useEffect(() => {
    cacheRef.current.clear()
    setReady(false)
    void composite()
  }, [composite, sample.id])

  return { canvasRef, ready, error, refresh: composite }
}

export async function loadOriginalImage(sample: SampleManifest): Promise<HTMLImageElement> {
  return loadImage(assetUrl(sample.id, sample.original))
}