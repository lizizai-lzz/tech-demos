export type CityStationApi = {
  getHud: () => void
  setSeason: (season: string) => void
  setPreset: (preset: string) => void
  setHour: (minuteOfDay: number) => void
  setControl: (id: string, value: number) => void
  toggleStormFront: () => boolean
  setPlaying: (value: boolean) => void
  setPlaybackRate: (rate: number) => void
  setSoundEnabled: (enabled: boolean) => Promise<void>
  setCity: (id: string) => Promise<void>
  setFacadeReveal: (value: number) => void
  look: (dx: number, dy: number) => void
  dispose: () => void
}

export function createCityStation(
  canvas: HTMLCanvasElement,
  options?: {
    onHud?: (hud: Record<string, unknown>) => void
    quality?: 'low' | 'medium' | 'high'
    cityId?: string
  },
): Promise<CityStationApi | null>