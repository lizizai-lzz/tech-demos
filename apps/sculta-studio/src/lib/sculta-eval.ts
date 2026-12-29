import type { ScultaEngine, ScultaInvariants, ScultaObservation } from 'sculta-3d'

export interface EvalArtifacts {
  glb: Uint8Array
  svg: string
  png: Uint8Array
  stl: Uint8Array
  obj: Uint8Array
}

export interface EvalSuccess {
  ok: true
  elapsedMs: number
  observation: ScultaObservation
  parts: Record<string, ScultaInvariants>
  artifacts: EvalArtifacts
  sceneExport: boolean
}

export interface EvalFailure {
  ok: false
  message: string
  elapsedMs?: number
}

export type EvalResult = EvalSuccess | EvalFailure

export interface RunEvalOptions {
  code: string
  sceneExport?: boolean
  focusPart?: string
}

function formatEvalError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

/** 在已加载的 WASM 引擎上求值；每次调用都会新建并在 finally 中释放 session。 */
export function runScultaEval(
  engine: ScultaEngine,
  options: RunEvalOptions,
): EvalResult {
  const session = engine.createSession()
  const started = performance.now()
  try {
    const observation = session.eval(options.code, { strict: true, dialect: 'pipe' })
    const elapsedMs = observation.elapsed_ms ?? performance.now() - started

    if (!observation.ok) {
      return {
        ok: false,
        elapsedMs,
        message: observation.text.trim() || '求值失败（几何或语法错误）',
      }
    }

    const sceneExport = options.sceneExport ?? false
    const partNames = Object.keys(observation.parts)
    const exportPart =
      options.focusPart ?? partNames.at(-1) ?? undefined

    const glb = sceneExport
      ? session.exportSceneBytes('glb')
      : session.exportBytes('glb', exportPart ? { part: exportPart } : undefined)

    const svg = session.exportSceneSvg()
    const png = session.exportScenePngBytes(512, 'quad')
    const stl = sceneExport
      ? session.exportSceneBytes('stl')
      : session.exportBytes('stl', exportPart ? { part: exportPart } : undefined)
    const obj = sceneExport
      ? session.exportSceneBytes('obj')
      : session.exportBytes('obj', exportPart ? { part: exportPart } : undefined)

    return {
      ok: true,
      elapsedMs,
      observation,
      parts: observation.parts,
      sceneExport,
      artifacts: { glb, svg, png, stl, obj },
    }
  } catch (error) {
    return {
      ok: false,
      elapsedMs: performance.now() - started,
      message: formatEvalError(error),
    }
  } finally {
    session.free()
  }
}