import commonGlsl from '@/sections-core/common.glsl?raw'
import vertexGlsl from '@/sections-core/vertex.glsl?raw'
import lightGlsl from '@/sections-core/light.glsl?raw'
import photoGlsl from '@/sections-core/photo.glsl?raw'
import resolveGlsl from '@/sections-core/resolve.glsl?raw'
import glsl0 from '@/sections-core/0.glsl?raw'
import glsl1 from '@/sections-core/1.glsl?raw'
import glsl2 from '@/sections-core/2.glsl?raw'
import glsl3 from '@/sections-core/3.glsl?raw'
import glsl4 from '@/sections-core/4.glsl?raw'
import glsl5 from '@/sections-core/5.glsl?raw'
import glsl6 from '@/sections-core/6.glsl?raw'
import glsl7 from '@/sections-core/7.glsl?raw'
import glsl8 from '@/sections-core/8.glsl?raw'
import glsl9 from '@/sections-core/9.glsl?raw'
import {
  buildKeyColorRgb,
  clamp,
  DEG,
  focalFromPickGreen,
  partIdFromPickBytes,
  unitNormal,
} from '@/lib/sections-math'
import type { ViewMode } from '@/lib/sections-data'

const SPECIMEN_GLSL = [glsl0, glsl1, glsl2, glsl3, glsl4, glsl5, glsl6, glsl7, glsl8, glsl9]

const GLSL_HEADER =
  '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;\n'

export type RendererStatus = {
  pass: number
  statusText: string
  mapBarMm: number | null
  mapBarPx: number | null
}

export type RendererCallbacks = {
  onStatus?: (status: RendererStatus) => void
  onPickPart?: (partId: number) => void
  onLensFocus?: (focal: number) => void
  onError?: (message: string) => void
}

export class SectionsRenderer {
  readonly canvas: HTMLCanvasElement
  readonly gl: WebGL2RenderingContext
  readonly studioAvailable: boolean

  specimenIndex = 0
  scale = 50
  look: ViewMode = 'live'
  selected = 0
  /** 相机、剖切平面、微距参数 — 与上游 m 数组一致 */
  m: number[] = []
  pass = 0
  dragTime = -1
  dirty = true
  waiting = false
  setLens = false
  fence: WebGLSync | null = null

  private progs: Record<string, WebGLProgram> = {}
  private vert: WebGLShader
  private accumTex: WebGLTexture
  private buf: WebGLFramebuffer
  private accumSize = ''
  private rgb: Float32Array
  private raf = 0
  private destroyed = false

  private cb: RendererCallbacks

  constructor(canvas: HTMLCanvasElement, callbacks: RendererCallbacks = {}) {
    this.cb = callbacks
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      preserveDrawingBuffer: true,
      alpha: false,
    })
    if (!gl) throw new Error('WebGL 2 不可用。请使用支持硬件加速的现代浏览器。')
    this.canvas = canvas
    this.gl = gl
    this.studioAvailable = !!gl.getExtension('EXT_color_buffer_float')
    this.vert = this.compileShader(gl.VERTEX_SHADER, vertexGlsl)
    this.rgb = buildKeyColorRgb()
    this.accumTex = this.makeTex2D(gl.NEAREST)
    this.buf = gl.createFramebuffer()!
    this.seedNoise3D()
    this.queue()
  }

  setSpecimen(index: number, scale: number, m: number[]) {
    this.specimenIndex = index
    this.scale = scale
    this.m = [...m]
    this.pass = 0
    this.dirty = true
    this.progs = {}
    this.queue()
  }

  setState(partial: {
    look?: ViewMode
    m?: number[]
    selected?: number
    setLens?: boolean
  }) {
    if (partial.look !== undefined) this.look = partial.look
    if (partial.m !== undefined) this.m = [...partial.m]
    if (partial.selected !== undefined) this.selected = partial.selected
    if (partial.setLens !== undefined) this.setLens = partial.setLens
    this.pass = 0
    this.dirty = true
    this.queue()
  }

  markQuickInteraction() {
    this.dragTime = performance.now()
    this.dirty = true
    this.queue()
  }

  pick(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect()
    const x = Math.floor(((clientX - rect.left) * this.canvas.width) / rect.width)
    const y =
      this.canvas.height -
      1 -
      Math.floor(((clientY - rect.top) * this.canvas.height) / rect.height)
    const { gl } = this
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(x, y, 1, 1)
    this.renderFrame(this.look, true)
    const q = new Uint8Array(4)
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q)
    gl.disable(gl.SCISSOR_TEST)

    const partId = partIdFromPickBytes(q[0], q[1], q[2], q[3])
    if (this.setLens && q[0]) {
      const focal = focalFromPickGreen(q[1])
      if (!this.m[10]) this.m[10] = 0.05
      this.m[9] = focal
      this.setLens = false
      this.cb.onLensFocus?.(focal)
      this.markQuickInteraction()
      return
    }
    const next = partId === this.selected ? 0 : partId
    this.selected = next
    this.cb.onPickPart?.(next)
    this.markQuickInteraction()
  }

  savePng(): void {
    this.canvas.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `Section-${String(this.specimenIndex + 1).padStart(2, '0')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    })
  }

  destroy() {
    this.destroyed = true
    if (this.raf) cancelAnimationFrame(this.raf)
  }

  private seedNoise3D() {
    const { gl } = this
    const pixels = new Uint8Array(64 ** 3 * 4)
    for (let j = 0; j < pixels.length; j++) {
      let v = j + 47
      for (let k = 0; k < 2; k++) v = Math.imul(v ^ (v >>> 16), 0x45d9f3b)
      pixels[j] = v ^ (v >>> 16)
    }
    this.makeTex3D(gl.LINEAR)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 64, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  }

  private compileShader(type: number, code: string): WebGLShader {
    const { gl } = this
    const s = gl.createShader(type)!
    gl.shaderSource(s, GLSL_HEADER + code)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s) ?? 'shader compile failed'
      throw new Error(log)
    }
    return s
  }

  private program(type: 'live' | 'studio' | 'resolve'): (name: string) => WebGLUniformLocation | null {
    const key = type === 'resolve' ? 'resolve' : `${type}${this.specimenIndex}`
    if (!this.progs[key]) {
      let code: string
      if (type === 'resolve') {
        code = resolveGlsl
      } else {
        const specimen = SPECIMEN_GLSL[this.specimenIndex]
        const tactile = type === 'studio' ? '#define TACTILE\n' : ''
        const lightMain = lightGlsl.split('void main()')[0]
        const tail = type === 'studio' ? lightMain + photoGlsl : lightGlsl
        code = tactile + commonGlsl + specimen + tail
      }
      const f = this.compileShader(this.gl.FRAGMENT_SHADER, code)
      const p = this.gl.createProgram()!
      this.gl.attachShader(p, this.vert)
      this.gl.attachShader(p, f)
      this.gl.linkProgram(p)
      if (!this.gl.getProgramParameter(p, this.gl.LINK_STATUS)) {
        throw new Error(this.gl.getProgramInfoLog(p) ?? 'link failed')
      }
      this.gl.deleteShader(f)
      this.progs[key] = p
    }
    const p = this.progs[key]
    this.gl.useProgram(p)
    return (name: string) => this.gl.getUniformLocation(p, name)
  }

  private makeTex2D(filter: number): WebGLTexture {
    const { gl } = this
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    return t
  }

  private makeTex3D(filter: number): WebGLTexture {
    const { gl } = this
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_3D, t)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, filter)
    return t
  }

  private initView(quick: boolean) {
    const w0 = this.canvas.clientWidth
    const h0 = this.canvas.clientHeight
  if (!w0 || !h0) return
    const ratio = quick
      ? Math.min(1, 620 / Math.sqrt(w0 * h0))
      : Math.min(
          2.2,
          Math.max(window.devicePixelRatio, 1.55),
          (this.look === 'studio' ? 1370 : 1910) / Math.sqrt(w0 * h0),
        )
    const w = Math.round(w0 * ratio)
    const h = Math.round(h0 * ratio)
    if (w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w
      this.canvas.height = h
      this.pass = 0
    }
    this.gl.viewport(0, 0, w, h)
  }

  private renderFrame(kind: ViewMode, picking = false) {
    const { gl } = this
    const w = this.canvas.width
    const h = this.canvas.height
    const photo = kind === 'studio' && !picking
    const map = kind === 'map'
    const loc = this.program(photo ? 'studio' : 'live')
    const [a, b, r, z, c, d, x, , X, Y, F, I, , G, K] = this.m
    let planeA = c
    let planeB = d
    let keep = K
    if (map) {
      planeA = c
      planeB = d
      keep = 0
    }
    const normal = unitNormal(planeA, planeB)
    gl.uniform2f(loc('res'), w, h)
    gl.uniform2f(loc('pan'), X, Y)
    gl.uniform4f(loc('cam'), a * DEG, b * DEG, r * DEG, z)
    gl.uniform4f(loc('plane'), normal[0], normal[1], normal[2], x / this.scale)
    gl.uniform1i(loc('mode'), map ? (picking ? 5 : 4) : picking ? 2 : 0)
    gl.uniform1i(loc('focus'), this.selected)
    gl.uniform1i(loc('keep'), keep)
    gl.uniform1f(loc('scale'), this.scale)
    gl.uniform3fv(loc('keyColor[0]'), this.rgb)
    if (!photo) {
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return
    }
    gl.uniform1f(loc('focal'), F)
    gl.uniform1f(loc('iris'), I)
    gl.uniform1f(loc('lightTurn'), this.m[11] * DEG)
    gl.uniform1f(loc('passNo'), this.pass)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buf)
    const sizeKey = `${w}x${h}`
    if (this.accumSize !== sizeKey) {
      gl.bindTexture(gl.TEXTURE_2D, this.accumTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.accumTex, 0)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Studio 帧缓冲不可用')
      }
      this.accumSize = sizeKey
    }
    gl.bindTexture(gl.TEXTURE_2D, null)
    if (!this.pass) gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, this.accumTex)
    const u = this.program('resolve')
    gl.uniform1f(u('exposure'), G / ++this.pass)
    gl.uniform2f(u('res'), w, h)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  private step = (t: number) => {
    if (this.destroyed) return
    this.waiting = false
    try {
      if (this.fence) {
        if (this.gl.clientWaitSync(this.fence, 0, 0) === this.gl.TIMEOUT_EXPIRED) {
          this.queue()
          return
        }
        this.gl.deleteSync(this.fence)
        this.fence = null
      }
      const quick = t - this.dragTime < 180
      this.initView(quick)
      if (this.dirty || quick) {
        this.pass = 0
        this.dirty = false
      }
      const renderKind = quick && this.look === 'studio' ? 'live' : this.look
      this.renderFrame(renderKind)

      let mapBarMm: number | null = null
      let mapBarPx: number | null = null
      if (this.look === 'map') {
        const density =
          (this.m[3] * Math.min(this.canvas.clientWidth, this.canvas.clientHeight)) / (2 * this.scale)
        const len = 85 / density
        const b = 10 ** Math.floor(Math.log10(len))
        const l = b * (len / b > 5 ? 5 : len / b > 2 ? 2 : 1)
        mapBarMm = l
        mapBarPx = l * density
      }

      const statusText = this.buildStatusText(quick)
      this.cb.onStatus?.({
        pass: this.pass,
        statusText,
        mapBarMm,
        mapBarPx,
      })

      this.fence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      this.gl.flush()
      if (quick || (this.look === 'studio' && this.pass < 96)) this.queue()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      this.cb.onError?.(msg)
    }
  }

  private buildStatusText(quick: boolean): string {
    if (this.setLens) return 'Click a surface to focus · 点击剖面设置焦距'
    if (this.selected) {
      return `Part ${this.selected} · Esc to clear · 已选中部件`
    }
    if (this.look === 'map') return 'Plane only · Drag to pan · 平面切片图'
    if (this.look === 'studio' && !quick) {
      return `Macro Studio · ${this.pass} / 96 samples · 微距累积`
    }
    return 'Drag orbit · Scroll zoom · Shift-pan · Click identify · 拖拽旋转'
  }

  queue() {
    if (!this.waiting && !this.destroyed) {
      this.waiting = true
      this.raf = requestAnimationFrame(this.step)
    }
  }

  zoom(factor: number) {
    this.m[3] = clamp(this.m[3] * factor, 0.32, 14)
    this.markQuickInteraction()
  }
}