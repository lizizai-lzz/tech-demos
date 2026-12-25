// Tree-shakeable public API. The lab, renderer, sound context and clock
// belong to the caller. Importing the package has no browser side effects.
export { createFire, fireDebug, firePresets, palettes, qualities } from './fire.js'
export { createFireFixture, fixtureNames } from './fixtures.js'
export { createThruster, thrusterNames } from './propulsion.js'
export { createFireArea } from './area.js'
export { createFireFront } from './spread.js'
export { createMetalwork, metalworkNames } from './metalwork.js'
export { createLava, createAshFlow } from './volcanic.js'
export { createThermalBody, createThermalStrip, sampleThermalColor, sampleThermalStateColor } from './thermal.js'
export { createFireSound, renderFireSound, prepareFireSound } from './sound.js'
export { createFireModule, readFireWeather, fireSignalKeys } from './host.js'
