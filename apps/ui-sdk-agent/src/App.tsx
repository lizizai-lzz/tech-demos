import { useCallback, useState } from 'react'
import { AgentConsole } from './components/AgentConsole'
import {
  ProjectSettingsForm,
  type ProjectFormState,
} from './components/ProjectSettingsForm'
import { DEFAULT_FORM } from './lib/playbook'

function App() {
  const [form, setForm] = useState<ProjectFormState>({ ...DEFAULT_FORM })

  const patchForm = useCallback((patch: Partial<ProjectFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }))
  }, [])

  const resetForm = useCallback(() => {
    setForm({ ...DEFAULT_FORM })
  }, [])

  return (
    <div className="desk">
      <section className="desk__main">
        <ProjectSettingsForm values={form} onChange={patchForm} />
      </section>
      <section className="desk__aside">
        <AgentConsole onResetForm={resetForm} />
      </section>
    </div>
  )
}

export default App