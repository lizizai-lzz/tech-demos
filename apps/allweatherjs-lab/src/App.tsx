import { useCallback, useRef, useState } from 'react'
import { ControlDeck } from '@/components/ControlDeck'
import { WeatherStage, type HudState } from '@/components/WeatherStage'
import type { ValleyStationApi } from '@/weather-station/valleyStation.js'

export default function App() {
  const [hud, setHud] = useState<HudState | null>(null)
  const [api, setApi] = useState<ValleyStationApi | null>(null)
  const [error, setError] = useState<string | null>(null)
  const flashNote = useRef(false)

  const onHud = useCallback((next: HudState) => {
    setHud(next)
    flashNote.current = true
  }, [])

  const onReady = useCallback((station: ValleyStationApi) => {
    setApi(station)
  }, [])

  return (
    <div className="bg-background text-foreground relative h-svh w-full overflow-hidden">
      <WeatherStage onHud={onHud} onReady={onReady} onError={setError} />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center p-3 md:p-4">
        <p className="bg-background/75 text-muted-foreground max-w-xl rounded-lg border border-border/60 px-3 py-2 text-center text-xs shadow-sm backdrop-blur-sm">
          首次进入：闪电可能伴随短促闪光。可在风暴锋面播放时观察风雨同步变化；音效需手动开启。
        </p>
      </div>

      <aside className="pointer-events-none absolute inset-x-3 bottom-3 z-20 md:inset-x-auto md:right-4 md:bottom-4 md:w-[min(100%,380px)]">
        <div className="pointer-events-auto">
          {error ? (
            <p className="bg-destructive/90 text-destructive-foreground mb-2 rounded-lg px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}
          <ControlDeck hud={hud} api={api} />
        </div>
      </aside>
    </div>
  )
}