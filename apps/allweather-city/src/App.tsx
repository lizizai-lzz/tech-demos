import { useCallback, useRef, useState } from 'react'
import { ControlDeck } from '@/components/ControlDeck'
import { WeatherStage, type HudState } from '@/components/WeatherStage'
import type { CityStationApi } from '@/weather-station/cityStation.js'
export default function App() {
  const [hud, setHud] = useState<HudState | null>(null)
  const [api, setApi] = useState<CityStationApi | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cityId, setCityId] = useState('shanghai-lujiazui')
  const [whiteModel, setWhiteModel] = useState(false)
  const [showAttribution, setShowAttribution] = useState(false)
  const flashNote = useRef(false)

  const onHud = useCallback((next: HudState) => {
    setHud(next)
    flashNote.current = true
  }, [])

  const onReady = useCallback((station: CityStationApi) => {
    setApi(station)
    station.setFacadeReveal(whiteModel ? 0 : 1)
  }, [whiteModel])

  const onCityChange = useCallback(
    async (id: string) => {
      setCityId(id)
      if (api) await api.setCity(id)
    },
    [api],
  )

  const onWhiteModel = useCallback(
    (on: boolean) => {
      setWhiteModel(on)
      api?.setFacadeReveal(on ? 0 : 1)
    },
    [api],
  )

  return (
    <div className="bg-background text-foreground relative h-svh w-full overflow-hidden">
      <WeatherStage onHud={onHud} onReady={onReady} onError={setError} />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center p-3 md:p-4">
        <p className="bg-background/75 text-muted-foreground max-w-xl rounded-lg border border-border/60 px-3 py-2 text-center text-xs shadow-sm backdrop-blur-sm">
          程序化现代城市 + AllWeatherJS 天空。拖动环顾；音效与署名默认关闭，可在控制台打开。
        </p>
      </div>

      {showAttribution ? (
        <div className="pointer-events-none absolute bottom-20 left-3 z-10 max-w-xs rounded-md border border-border/50 bg-background/80 px-2 py-1.5 text-[10px] leading-snug text-muted-foreground backdrop-blur-sm md:bottom-4">
          建筑数据来自 Overture Maps / OpenStreetMap 烘焙；AllWeatherJS（MIT）本地 vendored；Three.js。
        </div>
      ) : null}

      <aside className="pointer-events-none absolute inset-x-3 bottom-3 z-20 md:inset-x-auto md:right-4 md:bottom-4 md:w-[min(100%,400px)]">
        <div className="pointer-events-auto flex flex-col gap-2">
          {error ? (
            <p className="bg-destructive/90 text-destructive-foreground rounded-lg px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}
          <ControlDeck
            hud={hud}
            api={api}
            cityId={cityId}
            onCityChange={onCityChange}
            whiteModel={whiteModel}
            onWhiteModel={onWhiteModel}
            showAttribution={showAttribution}
            onShowAttribution={setShowAttribution}
          />
        </div>
      </aside>
    </div>
  )
}