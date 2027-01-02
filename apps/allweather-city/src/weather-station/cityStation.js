import * as T from 'three'
import {
  createWeather,
  createWeatherSky,
  createPrecipitation,
  createWeatherSound,
  presets,
  createStormFront,
  createLightning,
  createSquall,
} from '@allweather/index.js'
import { gust } from '../scene/squall.js'
import { cityMoments as moments } from '../scene/cityStart.js'
import { loadBakedCity } from '../lib/osm-fetch.ts'

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

/** @typedef {'summer'|'autumn'|'winter'|'spring'|'after'} SeasonKey */
/** @typedef {'clear'|'fair'|'cloudy'|'fog'|'drizzle'|'rain'|'storm'|'snow'} PresetKey */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{
 *   onHud?: (hud: Record<string, unknown>) => void,
 *   quality?: 'low'|'medium'|'high',
 * }} options
 */
export async function createCityStation(canvas, { onHud, quality: initialQuality, cityId = 'shanghai-lujiazui' } = {}) {
  const small = matchMedia('(max-width: 760px)').matches
  const touch = matchMedia('(pointer: coarse), (hover: none)').matches
  const compact = touch && Math.min(innerWidth, innerHeight) < 760
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches

  /** @type {SeasonKey} */
  let theme = 'autumn'
  let quality = initialQuality ?? (small || compact ? 'medium' : 'high')
  let playing = !quiet
  let rate = 1
  let dirty = true
  let frozen = false
  /** @type {PresetKey} */
  let preset = 'fair'
  let curated = true
  const edited = new Set()

  let audio, context
  let soundOn = false

  let renderer, sky, precipitation, city, squall, lightning
  /** @type {string} */
  let activeCityId = cityId
  let weather
  let revision = 0
  let disposed = false

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(46, 1, 2, 40000)
  const right = new T.Vector3()
  camera.position.set(900, 580, 1100)
  camera.rotation.order = 'YXZ'

  const shot = () => moments[theme] ?? moments.autumn
  const seasonArt = () => theme

  const homeYaw = () =>
    (shot()?.yaw ?? 0) +
    Math.max(0, 1.39 - innerWidth / Math.max(1, innerHeight)) *
      (weather?.stormFront ? 0.174 : shot()?.adjust ?? 0.266)
  const homePitch = () => shot()?.pitch ?? 0.19

  let home = homeYaw()
  let tilt = homePitch()
  let currentWidth
  let currentHeight

  const emitHud = (patch = {}) => {
    const s = weather?.state
    onHud?.({
      season: theme,
      preset,
      frozen,
      playing,
      rate,
      soundOn,
      quality,
      stormActive: !!s?.passage,
      stormProgress: s?.passage?.progress ?? 0,
      stormRemaining: s?.passage ? Math.ceil(30 - s.passage.phase) : 0,
      hour: s?.hour ?? shot().hour,
      wind: s?.speed?.toFixed(1) ?? '—',
      clouds: s ? Math.round(s.clouds * 100) : 0,
      speed: s ? Math.round(s.speed * 10) / 10 : 0,
      rain: s ? Math.round((frozen ? s.snow : s.rain) * 100) : 0,
      fog: s ? Math.round(s.fog * 100) : 0,
      night: s ? s.sun.y < -0.02 : false,
      cityId: activeCityId,
      ...patch,
    })
  }

  function createSimulation({ season = theme, preset: p = preset, hour, front } = {}) {
    lightning?.dispose()
    lightning = undefined
    theme = season
    const plate = shot()
    const startPreset = curated ? { ...presets[p], ...plate.weather } : p
    const frontObj = front === undefined ? null : createStormFront({ seed: plate.seed })
    let seeking = front !== undefined && front !== null

    weather = createWeather({
      preset: startPreset,
      seed: plate.seed ?? 2885,
      hour: hour ?? plate.hour,
      north: plate.north ?? 60,
      stormFront: frontObj,
      day: plate.day ?? 236,
      transition: 1.55,
      season: plate.season ?? 0,
      timeScale: 6,
      flashes: !quiet,
      onLightning: (flash) => {
        if (!soundOn || seeking) return
        flash.y = Math.min(
          flash.y,
          Math.max(camera.position.y, city?.groundAt(flash.x, flash.z) ?? 0),
        )
        right.setFromMatrixColumn(camera.matrixWorld, 0)
        audio?.lightning(flash, camera.position, right)
      },
    })

    if (curated) {
      for (const key of ['leafWater', 'wetness', 'snowCover']) {
        if (plate[key] !== undefined && (key === 'snowCover' || edited.rain === undefined)) {
          weather.state[key] = plate[key]
        }
      }
    }

    if (seeking) weather.update(front)
    seeking = false

    preset = typeof p === 'string' ? p : preset
    frozen = preset === 'snow'
    edited.clear()
    syncSlidersFromWeather()
    emitHud()
  }

  function syncSlidersFromWeather() {
    emitHud()
  }

  function particles(level) {
    const overhead = frozen
    const settings = { seed: 182, volume: overhead ? { radius: 10.2, above: 5.7, below: 4.25 } : undefined }
    const next = createPrecipitation({
      scene,
      quality: level,
      groundAt: overhead ? undefined : city.groundAt,
      snowDensity: frozen ? 6 : 1,
      ...settings,
    })
    squall.attach(next.group)
    precipitation?.dispose()
    precipitation = next
  }

  function size(place = false) {
    const width = Math.max(1, innerWidth)
    const height = Math.max(1, innerHeight)
    const ratio = Math.min(devicePixelRatio, quality === 'high' ? 1.5 : quality === 'medium' && !compact ? 1.25 : 1)
    if (currentWidth !== width || currentHeight !== height || renderer.getPixelRatio() !== ratio) {
      renderer.setDrawingBufferSize(width, height, ratio)
      currentWidth = width
      currentHeight = height
    }
    const yaw = homeYaw()
    camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight)
    camera.near = 2
    const plate = shot()
    camera.fov = plate?.fov ? plate.fov + (camera.aspect < 1 ? 9 : 0) : camera.aspect < 1 ? 63 : 46
    const pitch = homePitch()
    const eye = plate?.eye ?? 580
    if (place) {
      city?.place(seasonArt(), camera, yaw, eye)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      home = yaw
      tilt = pitch
    } else {
      camera.rotation.y += yaw - home
      camera.rotation.x += pitch - tilt
      home = yaw
      tilt = pitch
    }
    camera.updateProjectionMatrix()
    dirty = true
  }

  async function initRenderer() {
    const ticket = ++revision
    if (!navigator.gpu) {
      const { WebGLRenderer } = await import('../scene/webgl.js')
      if (ticket !== revision || disposed) return
      renderer = new WebGLRenderer({ canvas, antialias: !compact, powerPreference: 'high-performance' })
    } else {
      const adapter = await navigator.gpu.requestAdapter({ featureLevel: 'compatibility' }).catch(() => null)
      let candidate
      if (adapter) {
        try {
          const { WebGPURenderer } = await import('three/webgpu')
          const webCanvas = canvas.cloneNode()
          candidate = new WebGPURenderer({ canvas: webCanvas, antialias: !compact })
          await candidate.init()
          if (candidate.backend.isWebGPUBackend) {
            canvas.replaceWith(candidate.domElement)
            renderer = candidate
          }
        } catch (error) {
          console.warn('WebGPU unavailable, using WebGL.', error)
        }
        if (!renderer && candidate?.initialized) candidate.dispose()
      }
      if (!renderer) {
        const { WebGLRenderer } = await import('../scene/webgl.js')
        renderer = new WebGLRenderer({ canvas, antialias: !compact, powerPreference: 'high-performance' })
      }
    }
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.02
  }

  async function mountCity() {
    const ticket = ++revision
    const data = await loadBakedCity(activeCityId)
    if (!data) throw new Error(`无法加载城市数据：${activeCityId}`)
    createSimulation({ season: theme, preset: shot().preset, hour: shot().hour })
    sky = await createWeatherSky({ scene, renderer, camera })
    if (ticket !== revision || disposed) return
    squall = await createSquall(renderer)
    if (ticket !== revision || disposed) return
    const { createCityWorld } = await import('../city/buildCity.ts')
    if (ticket !== revision || disposed) return
    city = createCityWorld(scene, data, renderer)
    particles(quality)
    size(true)
    draw(0)
    renderer.setAnimationLoop(animate)
    window.addEventListener('resize', () => size())
  }

  const mixSound = {}
  let previous
  let deadline

  function draw(dt) {
    if (disposed) return
    const steps = Math.max(1, Math.ceil(dt / 0.1))
    const tick = dt / steps
  let state
    for (let i = 0; i < steps; i++) {
      state = weather.update(tick, camera.position)
      if (!state.passage) gust(state, theme)
      squall.advect(state, tick)
      if (i === steps - 1) break
      precipitation.update(camera, state, tick, undefined)
    }
    sky.update(state, quality)
    city?.update(state, camera)
    precipitation.update(camera, state, tick, undefined)
    squall.update(camera, state, theme, quality, undefined)
    if (
      city &&
      !quiet &&
      (state.passage || state.strike || (lightning && state.storm > 0.15))
    ) {
      lightning ??= createLightning({
        scene,
        seed: shot()?.channel ?? shot()?.seed ?? 2885,
        groundAt: city.groundAt,
      })
      lightning.update(camera, state)
    } else if (lightning) {
      lightning.dispose()
      lightning = undefined
    }
    if (audio && soundOn) {
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      const p = state.passage
      mixSound.gust = p?.gust ?? 0
      mixSound.windPan = p
        ? (p.weight * (state.windX * right.x + state.windZ * right.z)) /
          Math.max(0.001, Math.hypot(state.windX, state.windZ))
        : 0
      audio.update(Object.assign(mixSound, state))
    }
    city?.frame(camera, state)
    emitHud({ stormProgress: state.passage?.progress ?? 0, stormRemaining: state.passage ? Math.ceil(30 - state.passage.phase) : 0 })
    dirty = false
  }

  function animate(now) {
    if (document.hidden || disposed || (!dirty && !playing)) {
      previous = deadline = undefined
      return
    }
    if (previous !== undefined && now < deadline - 0.5) return
    const dt = previous === undefined ? 0 : Math.min(0.1, (now - previous) * 0.001)
    const interval = 1000 / (compact && quality !== 'high' ? 30 : 60)
    deadline = previous === undefined || now - deadline > interval ? now + interval : deadline + interval
    previous = now
    draw(playing ? dt * rate : 0)
    dirty = playing
  }

  function markDirty() {
    dirty = true
  }

  await initRenderer()
  if (disposed) return null
  await mountCity()

  const api = {
    getHud: () => emitHud(),
    setSeason(season) {
      const plate = moments[season]
      if (!plate) return
      theme = season
      curated = true
      edited.clear()
      createSimulation({ season, preset: plate.preset, hour: plate.hour })
      city?.reset?.()
      particles(quality)
      sky.invalidateHistory()
      size(true)
      markDirty()
    },
    setPreset(name) {
      if (!Object.hasOwn(presets, name)) return
      const phaseChange = frozen !== (name === 'snow')
      curated = false
      weather.state.cloudscape = null
      weather.state.rainbow = 0
      weather.set(name, { immediate: !playing })
      preset = name
      frozen = name === 'snow'
      if (!playing) {
        const { rain, snow } = presets[name]
        Object.assign(weather.state, { wetness: rain, leafWater: rain, snowCover: snow })
        sky.invalidateHistory()
      }
      syncSlidersFromWeather()
      if (phaseChange || !playing) particles(quality)
      markDirty()
    },
    setHour(minuteOfDay) {
      weather.setHour(clamp(minuteOfDay, 0, 1440) / 60)
      sky.invalidateHistory()
      markDirty()
      emitHud()
    },
    setControl(id, rawValue) {
      if (weather.stormFront) {
        weather.setStormFront(null)
        syncSlidersFromWeather()
        sky.invalidateHistory()
      }
      const value = +rawValue
      const key = id === 'rain' && frozen ? 'snow' : id
      edited.add(key)
      const patch = { [key]: value / (id === 'speed' ? 1 : 100) }
      if (id === 'rain' && !frozen) patch.storm = presets[preset].storm * (value / 100)
      weather.set(patch, { immediate: true })
      if (patch.snow !== undefined) weather.state.snowCover = patch.snow
      if (patch.rain !== undefined && !weather.state.cloudscape?.shower) {
        const s = weather.state
        s.wetness = playing ? Math.max(s.wetness, patch.rain) : patch.rain
        s.leafWater = playing ? Math.max(s.leafWater, patch.rain) : patch.rain
      }
      if (!playing && id === 'rain' && !value && precipitation.stats.impacts) particles(quality)
      markDirty()
      emitHud()
    },
    toggleStormFront() {
      if (weather.stormFront) {
        weather.setStormFront(null)
        syncSlidersFromWeather()
        sky.invalidateHistory()
        markDirty()
        emitHud()
        return false
      }
      playing = true
      rate = 1
      const season = theme === 'summer' ? 'summer' : 'autumn'
      const plate = moments[season]
      theme = season
      curated = true
      edited.clear()
      createSimulation({ season, preset: plate.preset, hour: plate.hour, front: 0 })
      particles(quality)
      sky.invalidateHistory()
      size(true)
      markDirty()
      emitHud()
      return true
    },
    setPlaying(value) {
      playing = value
      if (audio) audio.mute(!soundOn || !playing)
      markDirty()
      emitHud()
    },
    setPlaybackRate(value) {
      rate = value
      emitHud()
    },
    async setSoundEnabled(enabled) {
      if (!enabled) {
        soundOn = false
        audio?.mute(true)
        emitHud()
        return
      }
      if (!context) context = new AudioContext()
      await context.resume()
      if (!audio) {
        const voice = createWeatherSound(context, { seed: 7, volume: 0.72 })
        await voice.play(weather.state)
        audio = voice
      }
      soundOn = true
      audio.mute(!playing)
      emitHud()
    },
    async setCity(id) {
      if (id === activeCityId) return
      activeCityId = id
      city?.dispose()
      city = null
      const data = await loadBakedCity(id)
      if (!data || disposed) return
      const { createCityWorld } = await import('../city/buildCity.ts')
      city = createCityWorld(scene, data, renderer)
      particles(quality)
      size(true)
      markDirty()
      emitHud()
    },
    setFacadeReveal(value) {
      city?.setFacadeReveal(Math.min(1, Math.max(0, value)))
      markDirty()
    },
    look(dx, dy) {
      camera.rotation.y += dx
      camera.rotation.x = T.MathUtils.clamp(camera.rotation.x + dy, -0.66, 1.43)
      markDirty()
    },
    dispose() {
      if (disposed) return
      disposed = true
      revision++
      renderer?.setAnimationLoop(null)
      lightning?.dispose()
      squall?.dispose()
      precipitation?.dispose()
      city?.dispose()
      sky?.dispose()
      audio?.dispose()
      context?.close()
      renderer?.dispose()
    },
  }

  return api
}

export { presets, moments }