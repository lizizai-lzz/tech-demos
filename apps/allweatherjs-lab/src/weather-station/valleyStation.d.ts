export type ValleyStationApi = {
  setSeason: (season: string) => void
  setPreset: (name: string) => void
  setHour: (minuteOfDay: number) => void
  setControl: (id: string, value: number) => void
  toggleStormFront: () => boolean
  setPlaying: (value: boolean) => void
  setPlaybackRate: (value: number) => void
  setSoundEnabled: (enabled: boolean) => Promise<void>
  look: (dx: number, dy: number) => void
  dispose: () => void
}

export function createValleyStation(
  canvas: HTMLCanvasElement,
  options?: {
    onHud?: (hud: Record<string, unknown>) => void
    quality?: 'low' | 'medium' | 'high'
  },
): Promise<ValleyStationApi | null>

export const presets: Record<string, unknown>
export const moments: Record<string, unknown>