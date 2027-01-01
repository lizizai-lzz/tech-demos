import { Code2, Download, Layers3, Microscope } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useSectionsLab } from '@/hooks/useSectionsLab'
import { PART_HEX_COLORS } from '@/lib/sections-math'
import { fullLiveShaderSource } from '@/lib/shader-sources'
import { RECORDS, SPECIMEN_COUNT } from '@/lib/sections-data'
import { cn } from '@/lib/utils'

function ModeButton({
  active,
  onClick,
  children,
  disabled,
  title,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  disabled?: boolean
  title?: string
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? 'default' : 'outline'}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(active && 'border-primary')}
    >
      {children}
    </Button>
  )
}

export default function App() {
  const lab = useSectionsLab()

  return (
    <div className="grid h-full min-h-0 grid-cols-[88px_1fr_minmax(280px,340px)] grid-rows-[auto_minmax(0,1fr)_auto] bg-background">
      <header className="col-span-3 flex flex-wrap items-center gap-3 border-b border-border px-4 py-2">
        <span className="relative inline-block size-6 rounded-full border-2 border-primary">
          <span className="absolute top-[10px] left-[-5px] h-0.5 w-9 rotate-[-30deg] bg-primary" />
        </span>
        <div>
          <p className="font-mono text-xs tracking-[0.35em] text-primary">SECTIONS LAB</p>
          <p className="text-[11px] text-muted-foreground">体积剖切与内部结构工作台</p>
        </div>
        <div className="flex-1" />
        <div className="flex flex-wrap gap-1.5">
          <ModeButton active={lab.look === 'live'} onClick={() => lab.setViewMode('live')}>
            Live 实时
          </ModeButton>
          <ModeButton
            active={lab.look === 'studio'}
            onClick={() => lab.applyPreset('macro')}
            disabled={!lab.studioAvailable}
            title={
              lab.studioAvailable
                ? 'Macro Studio 微距累积'
                : '当前环境不支持浮点帧缓冲'
            }
          >
            <Microscope className="size-3.5" />
            Macro
          </ModeButton>
          <ModeButton active={lab.look === 'map'} onClick={() => lab.setViewMode('map')}>
            <Layers3 className="size-3.5" />
            Slice Map
          </ModeButton>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={lab.savePng}>
          <Download className="size-3.5" />
          Save PNG
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => lab.setShaderOpen(true)}>
          <Code2 className="size-3.5" />
          GLSL
        </Button>
      </header>

      <nav
        className="row-span-2 flex flex-col gap-1 overflow-y-auto border-r border-border p-1.5"
        aria-label="Specimens"
      >
        {Array.from({ length: SPECIMEN_COUNT }, (_, i) => (
          <button
            key={i}
            type="button"
            title={lab.chapter.title}
            onClick={() => lab.loadSpecimen(i)}
            className={cn(
              'relative min-h-[52px] flex-1 overflow-hidden rounded-md border bg-card p-0.5 transition-colors',
              i === lab.specimenIndex ? 'border-primary ring-1 ring-primary/40' : 'border-border hover:border-muted-foreground/40',
            )}
          >
            <img
              src={`/icons/${i}.jpg`}
              alt=""
              className="h-full w-full object-contain"
            />
            <span className="absolute left-1 top-0.5 font-mono text-[10px] text-foreground/90">
              {String(i + 1).padStart(2, '0')}
            </span>
          </button>
        ))}
      </nav>

      <main className="relative min-w-0 overflow-hidden bg-[var(--viewport)]">
        {lab.webglError ? (
          <div className="absolute inset-[12%] overflow-auto rounded-lg border border-destructive/40 bg-card p-4 text-sm text-destructive">
            <p className="font-medium">WebGL 2 不可用</p>
            <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{lab.webglError}</p>
            <p className="mt-3 text-foreground">
              请在启用硬件加速的 Chromium / Firefox / Safari 中打开本页。
            </p>
          </div>
        ) : (
          <canvas
            ref={lab.canvasRef}
            className="sections-canvas block h-full w-full"
            onPointerDown={lab.onPointerDown}
            onPointerMove={lab.onPointerMove}
            onPointerUp={lab.onPointerUp}
            onPointerCancel={lab.onPointerCancel}
            onWheel={lab.onWheel}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
        <div className="pointer-events-none absolute left-4 top-3 rounded bg-black/70 px-2 py-1 font-mono text-[11px] tracking-wide text-primary">
          {lab.stampLabel()}
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 max-w-[min(90%,480px)] rounded bg-black/75 px-2.5 py-1.5 text-xs text-foreground/90">
          {lab.status.statusText}
        </div>
        {lab.look === 'map' && lab.status.mapBarPx != null && lab.status.mapBarMm != null && (
          <div
            className="pointer-events-none absolute bottom-4 right-5 border border-white border-t-0 text-center font-mono text-xs text-white"
            style={{ width: lab.status.mapBarPx }}
          >
            {Math.round(lab.status.mapBarMm)} mm
          </div>
        )}
      </main>

      <aside className="row-span-2 flex min-h-0 flex-col overflow-hidden border-l border-border">
        <div className="overflow-y-auto p-4">
          <p className="font-mono text-[11px] uppercase tracking-widest text-primary">
            Object {lab.specimenLabel} / {String(SPECIMEN_COUNT).padStart(2, '0')}
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight tracking-tight">{lab.chapter.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{lab.chapter.tag}</p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            <ModeButton active={false} onClick={() => lab.applyPreset('mainCut')}>
              Main cut
            </ModeButton>
            <ModeButton active={false} onClick={() => lab.applyPreset('detail')}>
              Detail
            </ModeButton>
            <ModeButton active={lab.look === 'studio'} onClick={() => lab.applyPreset('macro')}>
              Macro
            </ModeButton>
          </div>

          <div className="mt-4 flex gap-4 border-b border-border">
            <button
              type="button"
              className={cn(
                'border-b-2 pb-2 text-sm',
                lab.sideTab === 'anatomy' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground',
              )}
              onClick={() => lab.setSideTab('anatomy')}
            >
              Anatomy 解剖
            </button>
            <button
              type="button"
              className={cn(
                'border-b-2 pb-2 text-sm',
                lab.sideTab === 'evidence' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground',
              )}
              onClick={() => lab.setSideTab('evidence')}
            >
              Evidence 依据
            </button>
          </div>

          {lab.sideTab === 'evidence' ? (
            <div className="mt-4 space-y-3 text-sm leading-relaxed">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">Documented</p>
                <p>{lab.record.documented}</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">Model</p>
                <p>{lab.record.model}</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">Unknown</p>
                <p>{lab.record.unknown}</p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">References</p>
                <ul className="mt-1 space-y-1">
                  {lab.record.links.map(([label, href]) => (
                    <li key={href}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {label} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              {lab.look === 'studio' && (
                <div className="mb-4 space-y-2 rounded-lg bg-muted/50 p-3">
                  <Label className="justify-between text-xs text-muted-foreground">
                    Lens blur 焦距模糊
                    <span className="font-mono text-foreground">{(lab.m[10] * 1000).toFixed(0)}</span>
                  </Label>
                  <input
                    type="range"
                    min={0}
                    max={150}
                    value={lab.m[10] * 1000}
                    className="w-full"
                    onChange={(e) => {
                      const next = [...lab.m]
                      next[10] = +e.target.value / 1000
                      lab.updateM(next, true)
                    }}
                  />
                  <Label className="justify-between text-xs text-muted-foreground">
                    Rotate lights
                    <span className="font-mono">{lab.m[11].toFixed(0)}°</span>
                  </Label>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={lab.m[11]}
                    className="w-full"
                    onChange={(e) => {
                      const next = [...lab.m]
                      next[11] = +e.target.value
                      lab.updateM(next, true)
                    }}
                  />
                  <Label className="justify-between text-xs text-muted-foreground">
                    Exposure
                    <span className="font-mono">{(lab.m[12] * 100).toFixed(0)}%</span>
                  </Label>
                  <input
                    type="range"
                    min={30}
                    max={180}
                    value={lab.m[12] * 100}
                    className="w-full"
                    onChange={(e) => {
                      const next = [...lab.m]
                      next[12] = +e.target.value / 100
                      lab.updateM(next, true)
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant={lab.setLens ? 'default' : 'outline'}
                    className="w-full"
                    onClick={() => lab.setSetLens(!lab.setLens)}
                  >
                    Lens focus · 点击剖面设焦
                  </Button>
                  <p className="text-center font-mono text-xs text-muted-foreground">
                    Samples {lab.status.pass} / 96
                  </p>
                </div>
              )}

              <p className="text-sm text-muted-foreground">{lab.chapter.story}</p>
              <p className="mt-1 text-xs text-muted-foreground/80">{lab.chapter.hint}</p>

              {lab.keepOption > 0 && lab.look !== 'map' && (
                <Button
                  type="button"
                  size="sm"
                  variant={lab.m[13] ? 'default' : 'outline'}
                  className="mt-3 w-full"
                  onClick={lab.toggleKeep}
                >
                  Keep {lab.specimenIndex === 0 ? 'balls' : 'coil'} whole
                </Button>
              )}

              <div className="mt-4 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary">
                  Material key
                </span>
                <Button type="button" size="xs" variant="ghost" onClick={() => lab.choosePart(0)}>
                  Clear
                </Button>
              </div>
              <PartsList lab={lab} />
            </div>
          )}
        </div>
      </aside>

      <footer className="col-span-2 border-t border-border px-4 py-3">
        <CutControls lab={lab} />
      </footer>

      <Sheet open={lab.shaderOpen} onOpenChange={lab.setShaderOpen}>
        <SheetContent side="right" className="w-full max-w-xl overflow-hidden sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>GLSL Inspector</SheetTitle>
            <SheetDescription>
              标本 {lab.specimenLabel} · 只读 SDF 源码（common + specimen + light）
            </SheetDescription>
          </SheetHeader>
          <pre className="mt-2 max-h-[calc(100vh-8rem)] overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed">
            {fullLiveShaderSource(lab.specimenIndex)}
          </pre>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function PartsList({ lab }: { lab: ReturnType<typeof useSectionsLab> }) {
  const parts = RECORDS[lab.specimenIndex].parts
  return (
    <div className="mt-2 divide-y divide-border">
      {parts.map(([name, line], j) => {
        const id = j + 1
        const active = lab.selectedPart === id
        return (
          <button
            key={name}
            type="button"
            onClick={() => lab.choosePart(lab.selectedPart === id ? 0 : id)}
            className={cn(
              'w-full px-2 py-2 text-left text-sm transition-colors',
              active && 'bg-primary/10 text-primary',
            )}
          >
            <span
              className="mr-2 inline-block size-2.5 rounded-full"
              style={{ background: PART_HEX_COLORS[id] }}
            />
            {name}
            {active && <span className="mt-1 block pl-5 text-xs text-foreground/90">{line}</span>}
          </button>
        )
      })}
    </div>
  )
}

function CutControls({ lab }: { lab: ReturnType<typeof useSectionsLab> }) {
  const { min, max } = { min: -1.48 * lab.scale, max: 1.48 * lab.scale }
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {(
        [
          { i: 6, label: 'Offset · mm', min, max, step: 0.01 },
          { i: 4, label: 'Yaw · °', min: -180, max: 180, step: 1 },
          { i: 5, label: 'Tilt · °', min: -90, max: 90, step: 1 },
        ] as const
      ).map(({ i, label, min, max, step }) => (
        <div key={i} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <Label>{label}</Label>
            <Input
              className="h-7 w-20 text-right font-mono text-xs"
              type="number"
              step={step}
              min={min}
              max={max}
              value={+lab.m[i].toFixed(3)}
              onChange={(e) => {
                const v = +e.target.value
                if (i === 6) lab.setOffset(v)
                else if (i === 4) lab.setYaw(v)
                else lab.setTilt(v)
              }}
            />
          </div>
          <input
            type="range"
            className="w-full"
            min={min}
            max={max}
            step={step}
            value={lab.m[i]}
            onChange={(e) => {
              const v = +e.target.value
              if (i === 6) lab.setOffset(v)
              else if (i === 4) lab.setYaw(v)
              else lab.setTilt(v)
            }}
          />
        </div>
      ))}
    </div>
  )
}