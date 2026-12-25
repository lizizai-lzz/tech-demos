import { useMemo } from 'react'
import type { Stroke } from 'sketch-svg-match'
import { BitmapPreview } from '@/components/BitmapPreview'
import { iconBodyForId } from '@/lib/icon-sets'
import { iconIdToContourBitmap, strokesToContourBitmap } from '@/lib/raster-preview'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface PrinciplePanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  strokes: Stroke[]
  selectedIconId: string | null
}

export function PrinciplePanel({
  open,
  onOpenChange,
  strokes,
  selectedIconId,
}: PrinciplePanelProps) {
  const sketchBitmap = useMemo(() => {
    if (strokes.length === 0)
      return null
    return strokesToContourBitmap(strokes)
  }, [strokes])

  const iconBitmap = useMemo(() => {
    if (!selectedIconId)
      return null
    const body = iconBodyForId(selectedIconId)
    if (!body)
      return null
    return iconIdToContourBitmap(body)
  }, [selectedIconId])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>原理检视</SheetTitle>
          <SheetDescription>
            笔迹与图标都会先栅格化成 32×32，再提取形态轮廓，生成 164 维左右的「形状指纹」。匹配只看轮廓几何，不理解图标语义。
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex flex-wrap justify-center gap-8">
          <BitmapPreview bitmap={sketchBitmap} label="当前笔迹轮廓" />
          <BitmapPreview bitmap={iconBitmap} label={selectedIconId ? `图标：${selectedIconId}` : '选中图标轮廓'} />
        </div>
        <p className="text-muted-foreground mt-6 text-sm leading-relaxed">
          描边图标、填充图标与手绘线条会先归一化到同一视觉域，因此「加号」笔画可以对应 Lucide 的 plus，而不会因为填充/描边风格不同而失效。复杂细节在 32×32 网格上会丢失，这是速度与鲁棒性之间的权衡。
        </p>
      </SheetContent>
    </Sheet>
  )
}