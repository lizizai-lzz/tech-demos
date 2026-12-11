import { icons as lucideIcons } from '@iconify-json/lucide'
import { icons as tablerIcons } from '@iconify-json/tabler'
import type { IconifyJSONLike } from 'sketch-svg-match'

export const LUCIDE: IconifyJSONLike = lucideIcons
export const TABLER: IconifyJSONLike = tablerIcons

/** 从 lucide:id 或 tabler:id 解析集合与短名。 */
export function parseIconId(fullId: string): { prefix: string; name: string } {
  const i = fullId.indexOf(':')
  if (i === -1)
    return { prefix: 'lucide', name: fullId }
  return { prefix: fullId.slice(0, i), name: fullId.slice(i + 1) }
}

export function iconBodyForId(fullId: string): {
  body: string
  width: number
  height: number
  left: number
  top: number
} | null {
  const { prefix, name } = parseIconId(fullId)
  const set = prefix === 'tabler' ? TABLER : LUCIDE
  const icon = set.icons[name]
  if (!icon)
    return null
  const h = set.height ?? set.width ?? 24
  const w = set.width ?? h
  return {
    body: icon.body,
    width: icon.width ?? w,
    height: icon.height ?? h,
    left: icon.left ?? set.left ?? 0,
    top: icon.top ?? set.top ?? 0,
  }
}