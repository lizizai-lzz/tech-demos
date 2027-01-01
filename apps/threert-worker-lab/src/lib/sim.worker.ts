import {
  initParticleState,
  stepSimulation,
  type SimulationParams,
} from './simulationCore'

export type WorkerRequest =
  | { type: 'init'; pageCount: number; bounds: SimulationParams['bounds']; seed: number }
  | {
      type: 'step'
      params: SimulationParams
      matrixBuffer: Float32Array
    }

export type WorkerResponse =
  | { type: 'ready' }
  | {
      type: 'stepped'
      stepMs: number
      matrixBuffer: Float32Array
    }

let state: Float32Array | null = null

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data
  if (msg.type === 'init') {
    state = new Float32Array(msg.pageCount * 10)
    initParticleState(state, msg.pageCount, msg.bounds, msg.seed)
    const response: WorkerResponse = { type: 'ready' }
    self.postMessage(response)
    return
  }

  if (msg.type === 'step' && state) {
    const matrices = msg.matrixBuffer
    const t0 = performance.now()
    stepSimulation(state, matrices, msg.params)
    const stepMs = performance.now() - t0
    const response: WorkerResponse = {
      type: 'stepped',
      stepMs,
      matrixBuffer: matrices,
    }
    self.postMessage(response, { transfer: [matrices.buffer] })
  }
}