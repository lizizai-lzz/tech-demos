import {
  DEFAULT_SPEEDS,
  finePointerParallaxEnabled,
  progressToScrollY,
  scrollProgress,
  type SpeedMultipliers,
} from "@/lib/parallax"
import type { QaFlags } from "@/lib/qa"
import { useCallback, useEffect, useRef, useState } from "react"

const SCROLL_SPACER_VH = 520

export function useScrollStage(qa: QaFlags) {
  const [p, setP] = useState(0)
  const [speeds, setSpeeds] = useState<SpeedMultipliers>(DEFAULT_SPEEDS)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const [coarsePointer, setCoarsePointer] = useState(false)
  const spacerRef = useRef<HTMLDivElement>(null)
  const appliedInitialP = useRef(false)

  const pointerEnabled = finePointerParallaxEnabled(coarsePointer, qa.reducedMotion)

  const syncFromScroll = useCallback(() => {
    const spacer = spacerRef.current
    if (!spacer) return
    const scrollY = window.scrollY
  const height = spacer.offsetHeight
    setP(scrollProgress(scrollY, height, window.innerHeight))
  }, [])

  useEffect(() => {
    const coarseMq = window.matchMedia("(pointer: coarse)")
    setCoarsePointer(coarseMq.matches)
    const onCoarse = () => setCoarsePointer(coarseMq.matches)
    coarseMq.addEventListener("change", onCoarse)
    return () => coarseMq.removeEventListener("change", onCoarse)
  }, [])

  useEffect(() => {
    if (qa.reducedMotion) document.documentElement.classList.add("reduced-motion")
    else document.documentElement.classList.remove("reduced-motion")
  }, [qa.reducedMotion])

  useEffect(() => {
    if (qa.screenshot) {
      document.body.classList.add("qa-screenshot")
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = "screenshot-ready"
        })
      })
    }
  }, [qa.screenshot])

  useEffect(() => {
    const onScroll = () => syncFromScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    syncFromScroll()
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [syncFromScroll])

  useEffect(() => {
    if (appliedInitialP.current || qa.initialP === null) return
    const spacer = spacerRef.current
    if (!spacer) return
    appliedInitialP.current = true
    const y = progressToScrollY(qa.initialP, spacer.offsetHeight, window.innerHeight)
    window.scrollTo({ top: y, behavior: qa.screenshot ? "auto" : "auto" })
    syncFromScroll()
  }, [qa.initialP, qa.screenshot, syncFromScroll])

  useEffect(() => {
    if (!pointerEnabled) {
      setPointer({ x: 0, y: 0 })
      return
    }
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2
      const ny = (e.clientY / window.innerHeight - 0.5) * 2
      setPointer({ x: nx, y: ny })
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [pointerEnabled])

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: qa.reducedMotion || qa.screenshot ? "auto" : "smooth",
    })
  }, [qa.reducedMotion, qa.screenshot])

  return {
    p,
    speeds,
    setSpeeds,
    pointer,
    pointerEnabled,
    spacerRef,
    scrollSpacerStyle: { height: `${SCROLL_SPACER_VH}vh` } as const,
    scrollToTop,
  }
}