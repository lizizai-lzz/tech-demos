import {
  DiffusionPipeline,
  Flux2KleinPipeline,
  Generator,
  KandinskyImageSRModularPipeline,
  ModularPipeline,
  RawImage,
  type LoadProgressEvent,
} from '@huggingface/diffusers'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  clampSteps,
  parseSeedInput,
  resolveDimensions,
} from '@/lib/generation-params'
import { createGalleryId, type GalleryItem } from '@/lib/gallery-types'
import {
  BONSAI_MODEL_ID,
  DEFAULT_STEPS,
  KANDINSKY_SR_MODEL_ID,
  type SizePreset,
} from '@/lib/models'
import {
  formatLoadProgress,
  formatPipelineProgress,
} from '@/lib/progress-text'

type Availability = {
  checked: boolean
  ok: boolean
  reason?: string
}

type LoadedKind = 'none' | 'txt2img' | 'upscale'

async function urlToRawImage(url: string): Promise<RawImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('无法读取图片'))
    el.src = url
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建画布')
  ctx.drawImage(img, 0, 0)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return RawImage.from(imageData)
}

export function useDiffusionWorkbench() {
  const txt2imgPipeRef = useRef<Awaited<
    ReturnType<typeof Flux2KleinPipeline.from_pretrained>
  > | null>(null)
  const upscalePipeRef = useRef<KandinskyImageSRModularPipeline | null>(null)

  const [availability, setAvailability] = useState<Availability>({
    checked: false,
    ok: false,
  })
  const [loadedKind, setLoadedKind] = useState<LoadedKind>('none')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('就绪')
  const [loadElapsedMs, setLoadElapsedMs] = useState(0)
  const [items, setItems] = useState<GalleryItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [compareUrls, setCompareUrls] = useState<{
    original: string
    upscaled: string
  } | null>(null)

  const loadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const txt2imgLoadSettledRef = useRef(false)

  const startLoadTimer = useCallback(() => {
    const start = Date.now()
    if (loadTimerRef.current) clearInterval(loadTimerRef.current)
    loadTimerRef.current = setInterval(() => {
      setLoadElapsedMs(Date.now() - start)
    }, 250)
  }, [])

  const stopLoadTimer = useCallback(() => {
    if (loadTimerRef.current) {
      clearInterval(loadTimerRef.current)
      loadTimerRef.current = null
    }
  }, [])

  const onLoadProgress = useCallback((event: LoadProgressEvent) => {
    if (txt2imgLoadSettledRef.current) return
    setStatus(formatLoadProgress(event))
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const result = await DiffusionPipeline.checkAvailability(BONSAI_MODEL_ID)
        if (cancelled) return
        setAvailability({ checked: true, ok: result.ok, reason: result.reason })
        if (!result.ok) {
          setStatus(result.reason ?? '当前环境无法运行 WebGPU 文生图')
        }
      } catch (error) {
        if (cancelled) return
        const message =
          error instanceof Error ? error.message : 'WebGPU 检测失败'
        setAvailability({ checked: true, ok: false, reason: message })
        setStatus(message)
      }
    })()
    return () => {
      cancelled = true
      stopLoadTimer()
      void txt2imgPipeRef.current?.dispose()
      void upscalePipeRef.current?.dispose()
    }
  }, [stopLoadTimer])

  const disposeUpscale = useCallback(async () => {
    if (upscalePipeRef.current) {
      await upscalePipeRef.current.dispose()
      upscalePipeRef.current = null
    }
  }, [])

  const disposeTxt2Img = useCallback(async () => {
    if (txt2imgPipeRef.current) {
      await txt2imgPipeRef.current.dispose()
      txt2imgPipeRef.current = null
    }
  }, [])

  const loadTxt2ImgModel = useCallback(async () => {
    if (busy) return
    if (!availability.ok) {
      setStatus(availability.reason ?? 'WebGPU 不可用')
      return
    }
    setBusy(true)
    txt2imgLoadSettledRef.current = false
    startLoadTimer()
    try {
      await disposeUpscale()
      if (loadedKind === 'upscale') setLoadedKind('none')

      const check = await DiffusionPipeline.checkAvailability(BONSAI_MODEL_ID)
      if (!check.ok) throw new Error(check.reason)

      setStatus('正在加载 Bonsai Image…')
      const pipe = await Flux2KleinPipeline.from_pretrained(BONSAI_MODEL_ID, {
        progress_callback: onLoadProgress,
      })
      await disposeTxt2Img()
      txt2imgPipeRef.current = pipe
      txt2imgLoadSettledRef.current = true
      setLoadedKind('txt2img')
      setStatus('文生图模型已就绪，可输入提示词生成')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '加载失败')
    } finally {
      stopLoadTimer()
      setBusy(false)
    }
  }, [
    availability.ok,
    availability.reason,
    busy,
    disposeTxt2Img,
    disposeUpscale,
    loadedKind,
    onLoadProgress,
    startLoadTimer,
    stopLoadTimer,
  ])

  const ensureUpscalePipe = useCallback(async () => {
    if (upscalePipeRef.current) return
    const check = await ModularPipeline.checkAvailability(KANDINSKY_SR_MODEL_ID)
    if (!check.ok) throw new Error(check.reason)

    await disposeTxt2Img()
    setLoadedKind('none')

    setStatus('正在加载 Kandinsky ImageSR…')
    startLoadTimer()
    try {
      const pipe = (await KandinskyImageSRModularPipeline.from_pretrained(
        KANDINSKY_SR_MODEL_ID,
        { progress_callback: onLoadProgress },
      )) as KandinskyImageSRModularPipeline
      await pipe.load_components({ dtype: 'bfloat16' })
      await disposeUpscale()
      upscalePipeRef.current = pipe
      setLoadedKind('upscale')
    } finally {
      stopLoadTimer()
    }
  }, [
    disposeTxt2Img,
    disposeUpscale,
    onLoadProgress,
    startLoadTimer,
    stopLoadTimer,
  ])

  const loadUpscaleModel = useCallback(async () => {
    if (busy) return
    setBusy(true)
    try {
      await ensureUpscalePipe()
      setStatus('超分模型已就绪')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '超分模型加载失败')
    } finally {
      setBusy(false)
    }
  }, [busy, ensureUpscalePipe])

  const generate = useCallback(
    async (input: {
      prompt: string
      size: SizePreset
      steps: number
      seedText: string
    }) => {
      if (busy) return
      const prompt = input.prompt.trim()
      if (!prompt) {
        setStatus('请输入提示词')
        return
      }
      if (!txt2imgPipeRef.current) {
        setStatus('请先加载文生图模型')
        return
      }

      const seedResult = parseSeedInput(input.seedText)
      if (!seedResult.ok) {
        setStatus(seedResult.error)
        return
      }

      const { width, height } = resolveDimensions(input.size)
      const steps = clampSteps(input.steps)

      setBusy(true)
      const t0 = performance.now()
      try {
        setStatus('正在生成…')
        const { images } = await txt2imgPipeRef.current({
          prompt,
          width,
          height,
          num_inference_steps: steps,
          generator: new Generator().manual_seed(seedResult.seed),
          progress_callback: (stage: string, step?: number, total?: number) => {
            setStatus(formatPipelineProgress(stage, step, total))
          },
        })
        const blob = await images[0]!.toBlob()
        const objectUrl = URL.createObjectURL(blob)
        const item: GalleryItem = {
          id: createGalleryId(),
          kind: 'txt2img',
          prompt,
          modelId: BONSAI_MODEL_ID,
          width,
          height,
          steps,
          seed: seedResult.seed,
          durationMs: performance.now() - t0,
          objectUrl,
        }
        setItems((prev) => [item, ...prev])
        setSelectedId(item.id)
        setCompareUrls(null)
        setStatus(`生成完成（${(item.durationMs / 1000).toFixed(1)} s）`)
        return seedResult.seed
      } catch (error) {
        setStatus(error instanceof Error ? error.message : '生成失败')
      } finally {
        setBusy(false)
      }
    },
    [busy],
  )

  const upscaleSelected = useCallback(
    async (creativity = 4) => {
      if (busy) return
      const source = items.find((i) => i.id === selectedId)
      if (!source) {
        setStatus('请先在画廊中选择一张图片')
        return
      }
      if (source.kind === 'upscale') {
        setStatus('请选择文生图原图进行超分')
        return
      }

      setBusy(true)
      const t0 = performance.now()
      try {
        if (!upscalePipeRef.current) {
          setStatus('正在准备超分模型（将卸载文生图以节省显存）…')
          await ensureUpscalePipe()
        }
        const pipe = upscalePipeRef.current
        if (!pipe) throw new Error('超分管道未就绪')

        setStatus('正在 2× 超分…')
        const picture = await urlToRawImage(source.objectUrl)
        const upscaledImages = await pipe({
          image: picture,
          upscale_factor: 2,
          creativity,
          progress_callback: (stage: string, step?: number, total?: number) => {
            setStatus(formatPipelineProgress(stage, step, total))
          },
        })
        const upscaled = upscaledImages[0]!
        const blob = await upscaled.toBlob()
        const objectUrl = URL.createObjectURL(blob)
        const outW = source.width * 2
        const outH = source.height * 2
        const item: GalleryItem = {
          id: createGalleryId(),
          kind: 'upscale',
          modelId: KANDINSKY_SR_MODEL_ID,
          width: outW,
          height: outH,
          seed: source.seed,
          durationMs: performance.now() - t0,
          objectUrl,
          upscaleFactor: 2,
          sourceId: source.id,
        }
        setItems((prev) => [item, ...prev])
        setSelectedId(item.id)
        setCompareUrls({
          original: source.objectUrl,
          upscaled: objectUrl,
        })
        setStatus(`超分完成（${(item.durationMs / 1000).toFixed(1)} s）`)
      } catch (error) {
        setStatus(error instanceof Error ? error.message : '超分失败')
      } finally {
        setBusy(false)
      }
    },
    [busy, ensureUpscalePipe, items, selectedId],
  )

  const downloadItem = useCallback(
    async (id: string) => {
      const item = items.find((i) => i.id === id)
      if (!item) return
      const a = document.createElement('a')
      a.href = item.objectUrl
      a.download = `diffusers-js-${item.kind}-${item.seed}.png`
      a.click()
      setStatus('已开始下载 PNG')
    },
    [items],
  )

  return {
    availability,
    loadedKind,
    busy,
    status,
    loadElapsedMs,
    items,
    selectedId,
    setSelectedId,
    compareUrls,
    loadTxt2ImgModel,
    loadUpscaleModel,
    generate,
    upscaleSelected,
    downloadItem,
    defaultSteps: DEFAULT_STEPS,
  }
}