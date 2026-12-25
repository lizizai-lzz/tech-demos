import {
  createRaceWorld,
  resetRace,
  simulateStep,
  snapshot,
} from '../physics/simulate'
import type { CarInput } from '../physics/types'

export type WorkerIn =
  | { type: 'reset' }
  | { type: 'input'; player: CarInput }
  | { type: 'start' }

export type WorkerOut = {
  type: 'state'
  snapshot: ReturnType<typeof snapshot>
}

const world = createRaceWorld()
let running = false

function tickLoop() {
  if (!running) return
  simulateStep(world)
  postMessage({ type: 'state', snapshot: snapshot(world) } satisfies WorkerOut)
  setTimeout(tickLoop, 1000 / 60)
}

self.onmessage = (ev: MessageEvent<WorkerIn>) => {
  const msg = ev.data
  if (msg.type === 'reset') {
    resetRace(world)
    postMessage({ type: 'state', snapshot: snapshot(world) } satisfies WorkerOut)
    return
  }
  if (msg.type === 'input') {
    world.inputs[0] = msg.player
    return
  }
  if (msg.type === 'start') {
    if (running) return
    running = true
    tickLoop()
  }
}