import { useCallback, useState } from 'react'
import type { PresetName } from '@threert/scene'
import { PAGE_COUNT_OPTIONS, type PageCountOption } from '@/lib/simulationCore'
import type { InspectorSnapshot } from '@/lib/threertBridge'
import { ThreeViewport } from '@/components/ThreeViewport'
import { InspectorDrawer } from '@/components/InspectorDrawer'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { SCENE_CATALOG, DEFAULT_SCENE_KEY } from '@/scenes/sceneCatalog'

export default function App() {
  const [sceneKey, setSceneKey] = useState(DEFAULT_SCENE_KEY)
  const [pageCount, setPageCount] = useState<PageCountOption>(9600)
  const [windVortex, setWindVortex] = useState(0.55)
  const [turbulence, setTurbulence] = useState(0.45)
  const [useWorker, setUseWorker] = useState(true)
  const [mainThreadLoad, setMainThreadLoad] = useState(false)
  const [preset, setPreset] = useState<PresetName>('cinematic')
  const [paused, setPaused] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [inspectorSnap, setInspectorSnap] = useState<InspectorSnapshot | null>(null)
  const [exportSignal, setExportSignal] = useState(0)
  const [exportKind, setExportKind] = useState<'glb' | 'png' | null>(null)

  const triggerExport = (kind: 'glb' | 'png') => {
    setExportKind(kind)
    setExportSignal((n) => n + 1)
  }

  const onExportDone = useCallback(() => setExportKind(null), [])

  const onInspectorSnapshot = useCallback((snap: InspectorSnapshot) => {
    setInspectorSnap((prev) => {
      if (prev && prev.engineCallCount === snap.engineCallCount) return prev
      return snap
    })
  }, [])

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground lg:flex-row">
      <main className="relative min-h-[45vh] flex-1 p-3 lg:min-h-0 lg:p-4">
        <ThreeViewport
          sceneKey={sceneKey}
          pageCount={pageCount}
          windVortex={windVortex}
          turbulence={turbulence}
          useWorker={useWorker}
          mainThreadLoad={mainThreadLoad}
          preset={preset}
          paused={paused}
          onInspectorSnapshot={onInspectorSnapshot}
          exportSignal={exportSignal}
          exportKind={exportKind}
          onExportDone={onExportDone}
        />
      </main>

      <aside className="flex w-full flex-col gap-4 border-t border-border/80 bg-card/40 p-4 lg:w-[360px] lg:border-t-0 lg:border-l">
        <header>
          <h1 className="text-lg font-semibold tracking-tight">ThreeRT Worker Lab</h1>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            @threert/scene 场景录制 + 9,600 书页空气动力学模拟，一键对比主线程与 Web Worker 帧率收益。
          </p>
        </header>

        <div className="space-y-2">
          <Label className="text-sm">场景</Label>
          <div className="grid grid-cols-3 gap-1">
            {Object.entries(SCENE_CATALOG).map(([key, def]) => (
              <Button
                key={key}
                size="sm"
                variant={sceneKey === key ? 'default' : 'outline'}
                className="text-[10px] px-1"
                onClick={() => setSceneKey(key)}
              >
                {def.label.replace('Great ', '').replace('Procedural ', '').replace('Kinetic ', '')}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {(SCENE_CATALOG[sceneKey] ?? SCENE_CATALOG[DEFAULT_SCENE_KEY]).description}
          </p>
        </div>

        <div className="space-y-3">
          <Label className="text-sm">模拟线程</Label>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="worker-switch" className="text-sm">
              Web Worker 卸载
            </Label>
            <Switch id="worker-switch" checked={useWorker} onCheckedChange={setUseWorker} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="load-switch" className="text-sm">
              主线程额外负载
            </Label>
            <Switch
              id="load-switch"
              checked={mainThreadLoad}
              onCheckedChange={setMainThreadLoad}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">书页数量</Label>
          <div className="flex flex-wrap gap-2">
            {PAGE_COUNT_OPTIONS.map((n) => (
              <Button
                key={n}
                size="sm"
                variant={pageCount === n ? 'default' : 'outline'}
                onClick={() => setPageCount(n)}
              >
                {n.toLocaleString()}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <MotionCtrl label="涡旋风力" value={windVortex} onChange={setWindVortex} />
          <MotionCtrl label="湍流扰动" value={turbulence} onChange={setTurbulence} />
        </div>

        <div className="space-y-2">
          <Label className="text-sm">ThreeRT 预设</Label>
          <div className="flex gap-2">
            {(['cinematic', 'preview'] as PresetName[]).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={preset === p ? 'default' : 'outline'}
                onClick={() => setPreset(p)}
              >
                {p}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPaused((p) => !p)}>
            {paused ? '继续' : '暂停'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => triggerExport('glb')}>
            导出 GLB
          </Button>
          <Button variant="outline" size="sm" onClick={() => triggerExport('png')}>
            导出 PNG
          </Button>
        </div>

        <InspectorDrawer
          snapshot={
            inspectorSnap ?? {
              settings: {
                name: 'ThreeRTWorkerLab',
                preset: 'cinematic',
                width: 1280,
                height: 720,
                time: 0,
                camera: 0,
              },
              syncStats: { created: 0, updated: 0, removed: 0 },
              preset: 'cinematic',
              resolvedPreset: {} as InspectorSnapshot['resolvedPreset'],
              engineCallCount: 0,
              recentCalls: [],
            }
          }
          open={inspectorOpen}
          onOpenChange={setInspectorOpen}
        />

        <div className="mt-auto flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          <Badge variant="outline">@threert/scene@0.2.1</Badge>
          <Badge variant="outline">THREE.InstancedMesh</Badge>
          <span>Transferable 双缓冲 · MIT</span>
        </div>
      </aside>
    </div>
  )
}

function MotionCtrl({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{value.toFixed(2)}</span>
      </div>
      <Slider
        min={0}
        max={1}
        step={0.01}
        value={[value]}
        onValueChange={(v) => {
          const next = Array.isArray(v) ? v[0] : v
          onChange(typeof next === 'number' ? next : 0)
        }}
      />
    </div>
  )
}