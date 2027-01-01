import { useEffect, useRef, useState } from 'react'
import type { ControlDef } from '@/data/controls'
import { loadMovesetScript } from '@/lib/load-moveset-script'

type Props = {
  control: ControlDef
}

export function MovesetStage({ control }: Props) {
  const formRef = useRef<HTMLFormElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [eventText, setEventText] = useState('就绪 · 在控件上操作以触发动画')

  useEffect(() => {
    let cancelled = false
    const form = formRef.current
    if (!form) return

    setStatus('loading')
    setEventText('加载控件中…')

    void loadMovesetScript(control.id)
      .then(() => {
        if (cancelled) return
        form.innerHTML = control.html
        const el = form.querySelector(control.tag) as HTMLElement | null
        if (el) {
          const types = [
            'change',
            'delete',
            'undo',
            'input',
            'refresh',
            'done',
            'publish',
            'blocked',
            'send',
            'save',
            'retry',
            'expire',
            'cure',
            'test',
            'transfer',
            'snooze',
            'say',
          ]
          for (const type of types) {
            el.addEventListener(type, (e) => {
              const detail = (e as CustomEvent).detail
              const tail =
                detail && typeof detail === 'object' && 'text' in detail
                  ? String((detail as { text: string }).text)
                  : ''
              setEventText(tail ? `${type} · ${tail}` : `${type} · 已触发`)
            })
          }
        }
        setStatus('ready')
        setEventText('就绪 · 按上方提示与控件交互')
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error')
          setEventText('控件加载失败，请刷新页面重试')
        }
      })

    return () => {
      cancelled = true
      form.innerHTML = ''
    }
  }, [control])

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const stop = (e: Event) => e.preventDefault()
    form.addEventListener('submit', stop)
    return () => form.removeEventListener('submit', stop)
  }, [control.id])

  return (
    <div className="flex flex-col items-center" aria-busy={status === 'loading'}>
      <form ref={formRef} className="moveset-form" />
      {status === 'loading' ? (
        <p className="mt-6 text-sm text-muted-foreground">正在加载 {control.name}…</p>
      ) : null}
      {status === 'error' ? (
        <p className="mt-6 text-sm text-destructive">脚本未能加载。</p>
      ) : null}
      <p
        className="mt-6 min-h-[1.5em] max-w-2xl text-center text-sm text-muted-foreground tabular-nums"
        aria-live="polite"
      >
        {eventText}
      </p>
    </div>
  )
}