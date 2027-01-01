import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CHAPTERS,
  detailCutState,
  keepOptionFor,
  macroState,
  mainCutState,
  RECORDS,
  scaleForSpecimen,
  type ViewMode,
} from '@/lib/sections-data'
import { clamp, clampOffset, DEG, specimenLabel } from '@/lib/sections-math'
import { SectionsRenderer, type RendererStatus } from '@/webgl/sections-renderer'

export type SideTab = 'anatomy' | 'evidence'

export function useSectionsLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<SectionsRenderer | null>(null)

  const [webglError, setWebglError] = useState<string | null>(null)
  const [specimenIndex, setSpecimenIndex] = useState(6)
  const [look, setLook] = useState<ViewMode>('live')
  const [sideTab, setSideTab] = useState<SideTab>('anatomy')
  const [selectedPart, setSelectedPart] = useState(0)
  const [m, setM] = useState<number[]>(() => mainCutState(6))
  const [scale, setScale] = useState(() => scaleForSpecimen(6))
  const [setLens, setSetLens] = useState(false)
  const [studioAvailable, setStudioAvailable] = useState(true)
  const [status, setStatus] = useState<RendererStatus>({
    pass: 0,
    statusText: '',
    mapBarMm: null,
    mapBarPx: null,
  })
  const [shaderOpen, setShaderOpen] = useState(false)

  const syncRenderer = useCallback(
    (patch?: Partial<{ look: ViewMode; m: number[]; selected: number; setLens: boolean }>) => {
      const r = rendererRef.current
      if (!r) return
      r.setState({
        look: patch?.look ?? look,
        m: patch?.m ?? m,
        selected: patch?.selected ?? selectedPart,
        setLens: patch?.setLens ?? setLens,
      })
    },
    [look, m, selectedPart, setLens],
  )

  const loadSpecimen = useCallback(
    (index: number) => {
      const i = (index + RECORDS.length) % RECORDS.length
      const s = scaleForSpecimen(i)
      const cut = mainCutState(i)
      setSpecimenIndex(i)
      setScale(s)
      setM(cut)
      setLook('live')
      setSelectedPart(0)
      setSetLens(false)
      setSideTab('anatomy')
      rendererRef.current?.setSpecimen(i, s, cut)
      rendererRef.current?.setState({ look: 'live', m: cut, selected: 0, setLens: false })
    },
    [],
  )

  const applyPreset = useCallback(
    (name: 'mainCut' | 'detail' | 'macro') => {
      if (name === 'mainCut') {
        const cut = mainCutState(specimenIndex)
        setM(cut)
        setLook('live')
        setSelectedPart(0)
        setSetLens(false)
        rendererRef.current?.setState({ look: 'live', m: cut, selected: 0, setLens: false })
        return
      }
      if (name === 'detail') {
        const cut = detailCutState(specimenIndex)
        setM(cut)
        setLook('live')
        setSelectedPart(0)
        setSetLens(false)
        rendererRef.current?.setState({ look: 'live', m: cut, selected: 0, setLens: false })
        return
      }
      const { m: macro, mode } = macroState(specimenIndex, studioAvailable)
      setM(macro)
      setLook(mode)
      setSelectedPart(0)
      setSetLens(false)
      setSideTab('anatomy')
      rendererRef.current?.setState({ look: mode, m: macro, selected: 0, setLens: false })
    },
    [specimenIndex, studioAvailable],
  )

  const setViewMode = useCallback(
    (mode: ViewMode) => {
      let nextM = m
      if (mode === 'map') {
        nextM = [...m]
        nextM[7] = 0
        nextM[8] = 0
        if (nextM[6] >= 1.47 * scale) nextM[6] = 0
        setM(nextM)
      }
      setLook(mode)
      setSetLens(false)
      setSideTab('anatomy')
      rendererRef.current?.setState({ look: mode, m: nextM, setLens: false })
    },
    [m, scale],
  )

  const updateM = useCallback((next: number[], quick = false) => {
    setM(next)
    rendererRef.current?.setState({ m: next })
    if (quick) rendererRef.current?.markQuickInteraction()
  }, [])

  const setOffset = useCallback(
    (value: number) => {
      const clamped = clampOffset(value, scale)
      const next = [...m]
      next[6] = clamped
      updateM(next)
    },
    [m, scale, updateM],
  )

  const setYaw = useCallback(
    (value: number) => {
      const next = [...m]
      next[4] = clamp(value, -180, 180)
      updateM(next)
    },
    [m, updateM],
  )

  const setTilt = useCallback(
    (value: number) => {
      const next = [...m]
      next[5] = clamp(value, -90, 90)
      updateM(next)
    },
    [m, updateM],
  )

  const toggleKeep = useCallback(() => {
    const keepVal = keepOptionFor(specimenIndex)
    if (!keepVal) return
    const next = [...m]
    next[13] = next[13] ? 0 : keepVal
    updateM(next)
  }, [m, specimenIndex, updateM])

  const choosePart = useCallback((id: number) => {
    setSelectedPart(id)
    if (id) setSideTab('anatomy')
    rendererRef.current?.setState({ selected: id })
    rendererRef.current?.markQuickInteraction()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const renderer = new SectionsRenderer(canvas, {
        onStatus: setStatus,
        onPickPart: (id) => {
          setSelectedPart(id)
          if (id) setSideTab('anatomy')
          rendererRef.current?.setState({ selected: id })
          rendererRef.current?.markQuickInteraction()
        },
        onLensFocus: () => setSetLens(false),
        onError: setWebglError,
      })
      rendererRef.current = renderer
      setStudioAvailable(renderer.studioAvailable)
      const initial = 6
      renderer.setSpecimen(initial, scaleForSpecimen(initial), mainCutState(initial))
      return () => renderer.destroy()
    } catch (e) {
      setWebglError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    syncRenderer()
  }, [syncRenderer])

  useEffect(() => {
    const onResize = () => rendererRef.current?.markQuickInteraction()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const pointers = useRef(new Map<number, PointerEvent>())
  const moved = useRef(0)

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    moved.current = pointers.current.size ? 100 : 0
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, e.nativeEvent)
  }, [])

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const prev = pointers.current.get(e.pointerId)
      if (!prev) return
      const dx = e.clientX - prev.clientX
      const dy = e.clientY - prev.clientY
      moved.current += Math.abs(dx) + Math.abs(dy)
      const next = [...m]
      if (pointers.current.size > 1) {
        const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1]
        if (other) {
          const len = (p: PointerEvent) =>
            Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY) + 1
          rendererRef.current?.zoom(len(e.nativeEvent) / len(prev))
        }
      }
      pointers.current.set(e.pointerId, e.nativeEvent)
      if (e.altKey) {
        next[2] += dx * 0.4
      } else if (e.shiftKey || e.buttons === 2 || look === 'map' || pointers.current.size > 1) {
        const canvas = canvasRef.current!
        const k = 2 / (Math.min(canvas.clientWidth, canvas.clientHeight) * next[3])
        next[7] -= dx * k
        next[8] += dy * k
      } else {
        const t = DEG * next[2]
        next[0] -= 0.38 * (dx * Math.cos(t) + dy * Math.sin(t))
        next[1] = clamp(next[1] + 0.38 * (dy * Math.cos(t) - dx * Math.sin(t)), -90, 90)
      }
      setM(next)
      rendererRef.current?.setState({ m: next })
      rendererRef.current?.markQuickInteraction()
    },
    [look, m],
  )

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      pointers.current.delete(e.pointerId)
      if (moved.current < 4 && e.button === 0) {
        rendererRef.current?.pick(e.clientX, e.clientY)
      }
    },
    [],
  )

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const v = Math.exp(-clamp(e.deltaY * 0.0025, -0.3, 0.3))
    rendererRef.current?.zoom(v)
    setM((prev) => {
      const next = [...prev]
      next[3] = clamp(next[3] * v, 0.32, 14)
      return next
    })
  }, [])

  const savePng = useCallback(() => rendererRef.current?.savePng(), [])

  const record = RECORDS[specimenIndex]
  const chapter = CHAPTERS[specimenIndex]
  const keepOption = keepOptionFor(specimenIndex)

  const stampLabel = () => {
    const on = m[13] && look !== 'map'
    if (on) return specimenLabel(specimenIndex) + (specimenIndex === 0 ? ' · Balls uncut' : ' · Coil uncut')
    if (look === 'map') return 'Plane only · 平面切片'
    return 'Reconstruction · 实时剖切'
  }

  return {
    canvasRef,
    webglError,
    specimenIndex,
    loadSpecimen,
    look,
    setViewMode,
    sideTab,
    setSideTab,
    selectedPart,
    choosePart,
    m,
    scale,
    setOffset,
    setYaw,
    setTilt,
    applyPreset,
    status,
    chapter,
    record,
    specimenLabel: specimenLabel(specimenIndex),
    studioAvailable,
    setLens,
    setSetLens,
    toggleKeep,
    keepOption,
    shaderOpen,
    setShaderOpen,
    savePng,
    stampLabel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onWheel,
    updateM,
  }
}