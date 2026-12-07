import type { RaceSnapshot } from '../physics/types'
import { TOTAL_LAPS } from '../physics/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function formatMs(ms: number | null): string {
  if (ms === null) return '—'
  const sec = ms / 1000
  return `${sec.toFixed(2)}s`
}

type Props = {
  snapshot: RaceSnapshot | null
  rendererLabel: string
  gapMeters: number | null
}

export function Hud({ snapshot, rendererLabel, gapMeters }: Props) {
  const player = snapshot?.cars[0]
  const rival = snapshot?.cars[1]
  const speedKmh = player ? Math.round((player.speed / 240) * 180) : 0

  return (
    <Card size="sm" className="h-full">
      <CardHeader>
        <CardTitle>遥测</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Row label="渲染后端" value={rendererLabel || '—'} />
        <Row
          label="圈数"
          value={player ? `${Math.min(player.lap + 1, TOTAL_LAPS)} / ${TOTAL_LAPS}` : '—'}
        />
        <Row label="速度" value={`${speedKmh} km/h`} />
        <Row label="本圈" value={formatMs(player?.lastLapMs ?? null)} />
        <Row label="最佳圈" value={formatMs(player?.bestLapMs ?? null)} />
        <Row
          label="与 AI·烈风差距"
          value={
            gapMeters === null
              ? '—'
              : `${gapMeters >= 0 ? '+' : ''}${gapMeters.toFixed(0)} m`
          }
        />
        <Row
          label="对手进度"
          value={
            rival
              ? `第 ${Math.min(rival.lap + 1, TOTAL_LAPS)} 圈 · ${(rival.progress * 100).toFixed(0)}%`
              : '—'
          }
        />
        <p className="text-xs text-muted-foreground">
          操作：WASD / 方向键加速转向，支持常见手柄。
        </p>
      </CardContent>
    </Card>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  )
}