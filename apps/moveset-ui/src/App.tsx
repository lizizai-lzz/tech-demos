import { useCallback, useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { MovesetStage } from '@/components/MovesetStage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { CONTROLS, type ControlId } from '@/data/controls'
import { cn } from '@/lib/utils'

const THEME_KEY = 'moveset-ui-demo-theme'

function syncMovesetTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export default function App() {
  const [activeId, setActiveId] = useState<ControlId>('delete')
  const [soundOn, setSoundOn] = useState(false)
  const [pageDark, setPageDark] = useState(() => {
    if (typeof window === 'undefined') return false
    const stored = localStorage.getItem(THEME_KEY)
    if (stored === 'dark') return true
    if (stored === 'light') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  const control = CONTROLS.find((c) => c.id === activeId) ?? CONTROLS[0]

  useEffect(() => {
    window.Moveset ??= {}
    window.Moveset.muted = true
  }, [])

  useEffect(() => {
    window.Moveset ??= {}
    window.Moveset.muted = !soundOn
  }, [soundOn])

  useEffect(() => {
    syncMovesetTheme(pageDark)
    localStorage.setItem(THEME_KEY, pageDark ? 'dark' : 'light')
  }, [pageDark])

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => {
      const t = root.dataset.theme
      if (t === 'dark') setPageDark(true)
      if (t === 'light') setPageDark(false)
    })
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  const onSoundToggle = useCallback((checked: boolean) => {
    setSoundOn(checked)
  }, [])

  return (
    <div className="min-h-svh">
      <header className="border-b border-border/70 bg-card/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Moveset UI 展台</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              十四个平平无奇的表单控件，各自藏着像素风必杀技。选一项在舞台区真机互动，特效由本地 vendored 的 MIT
              源码驱动。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <Switch
                id="sound"
                checked={soundOn}
                onCheckedChange={onSoundToggle}
                aria-label="音效"
              />
              <Label htmlFor="sound" className="flex cursor-pointer items-center gap-1.5 text-sm">
                {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                {soundOn ? '音效开' : '音效关（默认）'}
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="page-dark"
                checked={pageDark}
                onCheckedChange={setPageDark}
                aria-label="页面深色"
              />
              <Label htmlFor="page-dark" className="cursor-pointer text-sm">
                页面深色
              </Label>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,280px)_1fr]">
        <aside className="min-h-0">
          <Card className="h-full border-border/80">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">十四式 Moveset</CardTitle>
              <CardDescription>点击切换主舞台控件</CardDescription>
            </CardHeader>
            <CardContent className="p-0 pb-3">
              <ScrollArea className="h-[min(70vh,640px)] px-4">
                <ul className="flex flex-col gap-1.5 pr-3">
                  {CONTROLS.map((item) => {
                    const selected = item.id === activeId
                    return (
                      <li key={item.id}>
                        <Button
                          type="button"
                          variant={selected ? 'secondary' : 'ghost'}
                          className={cn(
                            'h-auto w-full flex-col items-start gap-1 py-3 text-left whitespace-normal',
                            selected && 'ring-1 ring-border',
                          )}
                          onClick={() => setActiveId(item.id)}
                        >
                          <span className="flex w-full items-center justify-between gap-2">
                            <span className="font-medium">{item.name}</span>
                            <Badge variant="outline" className="shrink-0 font-normal">
                              {item.move}
                            </Badge>
                          </span>
                          <span className="text-xs font-normal text-muted-foreground leading-snug">
                            {item.descriptionZh}
                          </span>
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </ScrollArea>
            </CardContent>
          </Card>
        </aside>

        <main className="min-w-0">
          <Card className="border-border/80 overflow-visible">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{control.name}</CardTitle>
                <Badge>{control.move}</Badge>
                <code className="text-xs text-muted-foreground">&lt;{control.tag}&gt;</code>
              </div>
              <CardDescription className="text-base leading-relaxed">
                {control.descriptionZh}
              </CardDescription>
              <p className="text-sm text-muted-foreground">操作提示：{control.hintZh}</p>
            </CardHeader>
            <CardContent className="moveset-stage-shell pb-10 pt-2">
              <MovesetStage key={control.id} control={control} />
            </CardContent>
          </Card>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            控件脚本与 LICENSE 位于{' '}
            <code className="rounded bg-muted px-1">public/vendor/moveset-ui/</code>，来源
            finktheartist/moveset-ui（MIT）
          </p>
        </main>
      </div>
    </div>
  )
}