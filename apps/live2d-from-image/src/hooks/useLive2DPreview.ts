import { useEffect, useRef, useState } from 'react'
import { createPhysics, stepPhysics, type PhysicsBundle } from '@/lib/physics'
import type { Live2DParams, ParamKey } from '@/lib/params'

export function useLive2DPreview(
  baseParams: Live2DParams,
  idleEnabled: boolean,
  held: Partial<Record<ParamKey, boolean>>,
) {
  const physicsRef = useRef<PhysicsBundle>(createPhysics())
  const idleRef = useRef({ t: 0, nextBlink: 2.5, blinkLeft: 0 })
  const [frame, setFrame] = useState<{
    physics: PhysicsBundle
    params: Live2DParams
  }>(() => ({
    physics: physicsRef.current,
    params: baseParams,
  }))

  useEffect(() => {
    let raf = 0
    const loop = () => {
      const dt = 1 / 60
      const idle = idleRef.current
      idle.t += dt

      const merged: Live2DParams = { ...baseParams }

      if (idleEnabled) {
        if (!held.ParamAngleX) merged.ParamAngleX += Math.sin(idle.t * 0.7) * 4
        if (!held.ParamAngleZ) merged.ParamAngleZ += Math.sin(idle.t * 0.55) * 3
        if (!held.ParamAngleY) merged.ParamAngleY += Math.sin(idle.t * 1.15) * 2

        idle.nextBlink -= dt
        if (
          idle.nextBlink <= 0 &&
          !held.ParamEyeLOpen &&
          !held.ParamEyeROpen
        ) {
          idle.blinkLeft = 0.14
          idle.nextBlink = 2.2 + Math.random() * 3.5
        }
        if (idle.blinkLeft > 0) {
          idle.blinkLeft -= dt
          if (!held.ParamEyeLOpen) merged.ParamEyeLOpen = 0.06
          if (!held.ParamEyeROpen) merged.ParamEyeROpen = 0.06
        }
      }

      stepPhysics(physicsRef.current, merged.ParamAngleZ, dt)
      setFrame({ physics: physicsRef.current, params: merged })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [baseParams, idleEnabled, held])

  return frame
}