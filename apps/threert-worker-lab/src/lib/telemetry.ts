export type ThreadMode = 'main' | 'worker'

export interface TelemetrySample {
  frameMs: number
  simMs: number
  fps: number
  dropped: number
}

export interface TelemetryFrameInput {
  frameMs: number
  simMs: number
}

const HISTORY = 120
const JANK_THRESHOLD_MS = 20

export class TelemetryCollector {
  readonly historyLength = HISTORY
  private readonly frameHistory = new Float32Array(HISTORY)
  private readonly simHistory = new Float32Array(HISTORY)
  private index = 0
  private filled = 0

  private lastFrameAt = 0
  private fps = 0
  private droppedTotal = 0
  private lastSimMs = 0
  private lastFrameMs = 0

  threadMode: ThreadMode = 'main'
  private readonly switchMarkers: { index: number; mode: ThreadMode }[] = []

  markThreadSwitch(mode: ThreadMode): void {
    this.threadMode = mode
    this.switchMarkers.push({ index: this.index, mode })
    if (this.switchMarkers.length > 8) this.switchMarkers.shift()
  }

  tick(input: TelemetryFrameInput): TelemetrySample {
    this.lastFrameMs = input.frameMs
    this.lastSimMs = input.simMs

    if (input.frameMs > JANK_THRESHOLD_MS) {
      this.droppedTotal++
    }

    const now = performance.now()
    if (this.lastFrameAt > 0) {
      const dt = now - this.lastFrameAt
      this.fps = dt > 0 ? 1000 / dt : 0
    }
    this.lastFrameAt = now

    this.frameHistory[this.index] = input.frameMs
    this.simHistory[this.index] = input.simMs
    this.index = (this.index + 1) % HISTORY
    if (this.filled < HISTORY) this.filled++

    return this.snapshot()
  }

  snapshot(): TelemetrySample {
    return {
      frameMs: this.lastFrameMs,
      simMs: this.lastSimMs,
      fps: this.fps,
      dropped: this.droppedTotal,
    }
  }

  getHistories(): {
    frame: Float32Array
    sim: Float32Array
    length: number
    markers: { index: number; mode: ThreadMode }[]
  } {
    const orderedFrame = new Float32Array(this.filled)
    const orderedSim = new Float32Array(this.filled)
    for (let i = 0; i < this.filled; i++) {
      const src = (this.index - this.filled + i + HISTORY) % HISTORY
      orderedFrame[i] = this.frameHistory[src]
      orderedSim[i] = this.simHistory[src]
    }
    return {
      frame: orderedFrame,
      sim: orderedSim,
      length: this.filled,
      markers: [...this.switchMarkers],
    }
  }

  reset(): void {
    this.frameHistory.fill(0)
    this.simHistory.fill(0)
    this.index = 0
    this.filled = 0
    this.droppedTotal = 0
    this.lastFrameAt = 0
    this.switchMarkers.length = 0
  }
}

/** 可选主线程额外负载（乘法迭代） */
export function burnMainThread(iterations: number): void {
  let x = 1.0001
  for (let i = 0; i < iterations; i++) {
    x = Math.sin(x) * Math.cos(x * 1.0003) + Math.sqrt(Math.abs(x) + 1)
  }
  // 防止被优化掉
  if (x > 1e9) console.log(x)
}