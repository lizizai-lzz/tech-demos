export type BuiltinFontId = 'caveat' | 'dancing'

export interface BuiltinFont {
  id: BuiltinFontId
  label: string
  path: string
  cssFamily: string
}

export const BUILTIN_FONTS: BuiltinFont[] = [
  {
    id: 'caveat',
    label: 'Caveat',
    path: '/fonts/caveat/Caveat.ttf',
    cssFamily: 'CaveatWeb',
  },
  {
    id: 'dancing',
    label: 'Dancing Script',
    path: '/fonts/dancingscript/DancingScript.ttf',
    cssFamily: 'DancingScriptWeb',
  },
]

export function builtinById(id: BuiltinFontId): BuiltinFont {
  const f = BUILTIN_FONTS.find((x) => x.id === id)
  if (!f) throw new Error(`未知内置字体: ${id}`)
  return f
}