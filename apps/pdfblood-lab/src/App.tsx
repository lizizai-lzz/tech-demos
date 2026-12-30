import { useEffect } from 'react'
import { FileText, Layers, Wand2 } from 'lucide-react'
import { Toaster } from 'sonner'
import { PdfLabProvider, usePdfLab } from './context/PdfLabContext'
import { ReadTab } from './components/ReadTab'
import { HtmlTab } from './components/HtmlTab'
import { PageOpsTab } from './components/PageOpsTab'
import { Button } from './components/ui/button'
import { cn } from './lib/utils'

const TABS = [
  { id: 'read' as const, label: 'Read & Tables', icon: FileText },
  { id: 'html' as const, label: 'HTML → PDF', icon: Wand2 },
  { id: 'ops' as const, label: 'Page Ops', icon: Layers },
]

function LabShell() {
  const { activeTab, setActiveTab, workerReady, loadSample, readResult } = usePdfLab()

  useEffect(() => {
    if (workerReady && !readResult) void loadSample()
  }, [workerReady, readResult, loadSample])

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/80 bg-[#faf8f4]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c41e3a]">pdfblood · WASM</p>
            <h1 className="font-heading mt-1 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              pdfblood Lab
            </h1>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              浏览器 Web Worker 内运行 pdfblood.wasm：解析、表格、HTML 编译与页面编排，零后端。
            </p>
          </div>
          <nav className="flex flex-wrap gap-1 rounded-xl border border-border bg-background p-1 shadow-sm">
            {TABS.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={activeTab === id ? 'default' : 'ghost'}
                className={cn('gap-1.5', activeTab !== id && 'text-muted-foreground')}
                onClick={() => setActiveTab(id)}
              >
                <Icon className="size-3.5" />
                {label}
              </Button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {activeTab === 'read' && <ReadTab />}
        {activeTab === 'html' && <HtmlTab />}
        {activeTab === 'ops' && <PageOpsTab />}
      </main>
      <Toaster richColors position="bottom-center" />
    </div>
  )
}

export default function App() {
  return (
    <PdfLabProvider>
      <LabShell />
    </PdfLabProvider>
  )
}