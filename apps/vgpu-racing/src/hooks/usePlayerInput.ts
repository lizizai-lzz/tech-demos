import { useEffect, useRef } from 'react'
import type { CarInput } from '../physics/types'

const ZERO: CarInput = { throttle: 0, steer: 0 }

export function usePlayerInput(enabled: boolean) {
  const inputRef = useRef<CarInput>({ ...ZERO })
  const keysRef = useRef(new Set<string>())

  useEffect(() => {
    if (!enabled) return

    const onKey = (down: boolean) => (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase()
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          k,
        )
      ) {
        ev.preventDefault()
        if (down) keysRef.current.add(k)
        else keysRef.current.delete(k)
      }
    }

    const down = onKey(true)
    const up = onKey(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    let raf = 0
    const pump = () => {
      const keys = keysRef.current
      let throttle = 0
      let steer = 0
      if (keys.has('w') || keys.has('arrowup')) throttle += 1
      if (keys.has('s') || keys.has('arrowdown')) throttle -= 0.6
      if (keys.has('a') || keys.has('arrowleft')) steer -= 1
      if (keys.has('d') || keys.has('arrowright')) steer += 1

      const pads = navigator.getGamepads?.() ?? []
      for (const pad of pads) {
        if (!pad) continue
        const gas = pad.buttons[7]?.value ?? 0
        const brake = pad.buttons[6]?.value ?? 0
        throttle = Math.max(throttle, gas - brake * 0.5)
        const axis = pad.axes[0] ?? 0
        if (Math.abs(axis) > 0.15) steer = axis
      }

      inputRef.current = {
        throttle: Math.max(-0.6, Math.min(1, throttle)),
        steer: Math.max(-1, Math.min(1, steer)),
      }
      raf = requestAnimationFrame(pump)
    }
    raf = requestAnimationFrame(pump)
    return () => cancelAnimationFrame(raf)
  }, [enabled])

  return inputRef
}