import { Icon } from '@iconify/react'
import { parseIconId } from '@/lib/icon-sets'

interface IconGlyphProps {
  id: string
  className?: string
  size?: number
}

/** 使用本地 Iconify 集合离线渲染图标。 */
export function IconGlyph({ id, className, size = 32 }: IconGlyphProps) {
  const { prefix, name } = parseIconId(id)
  return (
    <Icon
      icon={`${prefix}:${name}`}
      className={className}
      width={size}
      height={size}
    />
  )
}