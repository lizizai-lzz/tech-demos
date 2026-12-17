import type { AgentComponent } from '@ui-sdk/react/agent'
import {
  ChevronRight,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { agent } from '../agent'
import { Button } from './ui/button'
import {
  DEFAULT_FORM,
  PLAYBOOK_STEPS,
  type PlaybookStep,
} from '../lib/playbook'

type AgentConsoleProps = {
  onResetForm: () => void
}

type StepLog = {
  index: number
  ok: boolean
  message: string
}

export function AgentConsole({ onResetForm }: AgentConsoleProps) {
  const [snapshot, setSnapshot] = useState<AgentComponent[]>([])
  const [activeStep, setActiveStep] = useState(0)
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<StepLog[]>([])

  const refreshSnapshot = useCallback(() => {
    setSnapshot(agent.snapshot())
  }, [])

  useEffect(() => {
    refreshSnapshot()
    return agent.subscribe(() => {
      refreshSnapshot()
    })
  }, [refreshSnapshot])

  const runStep = async (step: PlaybookStep, index: number) => {
    setRunning(true)
    try {
      const result = await agent.act({
        steps: [{ ref: step.ref, action: step.action, args: step.args }],
      })
      setLogs((prev) => [
        ...prev,
        {
          index,
          ok: result.ok,
          message: result.ok
            ? `${step.title} — 成功`
            : `${step.title} — ${result.error?.message ?? '失败'}`,
        },
      ])
      refreshSnapshot()
      return result.ok
    } finally {
      setRunning(false)
    }
  }

  const handlePlayStep = async () => {
    if (activeStep >= PLAYBOOK_STEPS.length || running) return
    const ok = await runStep(PLAYBOOK_STEPS[activeStep], activeStep)
    if (ok) setActiveStep((s) => Math.min(s + 1, PLAYBOOK_STEPS.length))
  }

  const handlePlayAll = async () => {
    if (running) return
    setRunning(true)
    try {
      let cursor = activeStep
      while (cursor < PLAYBOOK_STEPS.length) {
        const step = PLAYBOOK_STEPS[cursor]
        const ok = await runStep(step, cursor)
        if (!ok) break
        cursor += 1
        setActiveStep(cursor)
      }
    } finally {
      setRunning(false)
    }
  }

  const handleReset = () => {
    onResetForm()
    setActiveStep(0)
    setLogs([])
    requestAnimationFrame(refreshSnapshot)
  }

  return (
    <aside className="agent-console" aria-label="Agent 操作台">
      <header className="agent-console__header">
        <h2>Agent 空跑控制台</h2>
        <p>脚本逐步调用 <code>snapshot()</code> / <code>act()</code>，不接 LLM。</p>
      </header>

      <section className="agent-console__panel">
        <div className="agent-console__panel-title">
          <span>实时 snapshot()</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshSnapshot}
            type="button"
          >
            刷新
          </Button>
        </div>
        <pre className="agent-console__json">
          {JSON.stringify(snapshot, null, 2)}
        </pre>
      </section>

      <section className="agent-console__panel">
        <div className="agent-console__panel-title">剧本步骤</div>
        <ol className="playbook-list">
          {PLAYBOOK_STEPS.map((step, index) => {
            const status =
              index < activeStep
                ? 'done'
                : index === activeStep
                  ? 'current'
                  : 'todo'
            return (
              <li
                key={step.title}
                className={`playbook-list__item playbook-list__item--${status}`}
              >
                <span className="playbook-list__badge">{index + 1}</span>
                <div>
                  <p className="playbook-list__title">{step.title}</p>
                  <p className="playbook-list__meta">
                    {step.ref} → {step.action}
                    {step.args?.length ? `(${JSON.stringify(step.args)})` : ''}
                  </p>
                </div>
                {status === 'current' ? (
                  <ChevronRight className="playbook-list__icon" size={16} />
                ) : null}
              </li>
            )
          })}
        </ol>

        <div className="agent-console__actions">
          <Button
            variant="secondary"
            size="sm"
            disabled={running || activeStep >= PLAYBOOK_STEPS.length}
            onClick={() => void handlePlayStep()}
          >
            <SkipForward size={14} />
            执行一步
          </Button>
          <Button
            size="sm"
            disabled={running || activeStep >= PLAYBOOK_STEPS.length}
            onClick={() => void handlePlayAll()}
          >
            <Play size={14} />
            全部播放
          </Button>
          <Button variant="ghost" size="sm" disabled={running} onClick={handleReset}>
            <RotateCcw size={14} />
            重置
          </Button>
        </div>

        {logs.length > 0 ? (
          <ul className="agent-console__log">
            {logs.map((log) => (
              <li
                key={`${log.index}-${log.message}`}
                data-ok={log.ok}
              >
                {log.message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="agent-console__hint">
            默认表单：{DEFAULT_FORM.projectName} / {DEFAULT_FORM.region}
          </p>
        )}
      </section>
    </aside>
  )
}