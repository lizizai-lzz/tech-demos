import { useMemo } from 'react'
import { CharacterStage } from '@/components/CharacterStage'
import { createPhysics } from '@/lib/physics'
import type { Live2DParams } from '@/lib/params'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const POSES: Array<{ label: string; x: number; y: number; z: number }> = [
  { label: '左上', x: -22, y: -16, z: -8 },
  { label: '上', x: 0, y: -20, z: 0 },
  { label: '右上', x: 22, y: -16, z: 8 },
  { label: '左', x: -28, y: 0, z: -12 },
  { label: '正面', x: 0, y: 0, z: 0 },
  { label: '右', x: 28, y: 0, z: 12 },
  { label: '左下', x: -18, y: 14, z: -6 },
  { label: '下', x: 0, y: 18, z: 0 },
  { label: '右下', x: 18, y: 14, z: 6 },
]

type Props = { open: boolean; onClose: () => void }

export function NinePoseGrid({ open, onClose }: Props) {
  const physics = useMemo(() => createPhysics(), [])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <Card className="max-h-[90vh] w-full max-w-4xl overflow-y-auto">
        <CardHeader>
          <CardTitle>九宫格转头检查</CardTitle>
          <CardDescription>
            对应上游 nine-pose head turn 质检：九种头部朝向下分层合成是否自然。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {POSES.map((pose) => {
              const params: Live2DParams = {
                ParamAngleX: pose.x,
                ParamAngleY: pose.y,
                ParamAngleZ: pose.z,
                ParamEyeLOpen: 1,
                ParamEyeROpen: 1,
                ParamMouthOpenY: 0,
                ParamBodyAngleZ: pose.z * 0.3,
              }
              return (
                <div key={pose.label} className="flex flex-col items-center gap-1">
                  <CharacterStage
                    scale={0.42}
                    options={{
                      params,
                      physics,
                      aligned: true,
                      visibility: {},
                      opacity: {},
                    }}
                  />
                  <span className="text-muted-foreground text-xs">{pose.label}</span>
                </div>
              )
            })}
          </div>
          <button
            type="button"
            className="mt-4 text-sm text-primary underline"
            onClick={onClose}
          >
            关闭
          </button>
        </CardContent>
      </Card>
    </div>
  )
}