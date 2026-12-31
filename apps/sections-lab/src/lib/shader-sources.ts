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
import commonGlsl from '@/sections-core/common.glsl?raw'
import lightGlsl from '@/sections-core/light.glsl?raw'

export const SPECIMEN_SDF_SOURCES = [
  glsl0,
  glsl1,
  glsl2,
  glsl3,
  glsl4,
  glsl5,
  glsl6,
  glsl7,
  glsl8,
  glsl9,
] as const

export function fullLiveShaderSource(specimenIndex: number): string {
  const body = SPECIMEN_SDF_SOURCES[specimenIndex] ?? ''
  return `// common.glsl + ${specimenIndex}.glsl + light.glsl\n\n${commonGlsl}\n${body}\n${lightGlsl}`
}