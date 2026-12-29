import { loadSculta, type ScultaEngine } from 'sculta-3d/edge'
import scultaWasm from 'sculta-3d/sculta.wasm?url'

let enginePromise: Promise<ScultaEngine> | null = null

export function getScultaEngine(): Promise<ScultaEngine> {
  if (!enginePromise) {
    enginePromise = loadSculta(scultaWasm)
  }
  return enginePromise
}