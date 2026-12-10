export interface QaFlags {
  initialP: number | null
  screenshot: boolean
  reducedMotion: boolean
  inspect: boolean
}

export function parseQaFlags(search: string): QaFlags {
  const params = new URLSearchParams(search)
  const pRaw = params.get("p")
  let initialP: number | null = null
  if (pRaw !== null) {
    const n = Number(pRaw)
    if (!Number.isNaN(n)) initialP = Math.min(1, Math.max(0, n))
  }
  return {
    initialP,
    screenshot: params.get("screenshot") === "1",
    reducedMotion:
      params.get("reducedMotion") === "1" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    inspect: params.get("inspect") === "1",
  }
}