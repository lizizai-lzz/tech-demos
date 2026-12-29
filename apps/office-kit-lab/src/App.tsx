import { FileText, LineChart, Presentation } from 'lucide-react'
import { Toaster } from 'sonner'
import { ChartsLab } from '@/components/ChartsLab'
import { SlidesLab } from '@/components/SlidesLab'
import { WordLab } from '@/components/WordLab'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function App() {
  return (
    <div className="min-h-svh bg-background">
      <header className="border-b bg-card/50">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-semibold tracking-tight">Office Kit Lab</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            浏览器内 Extend Office Kit（Rust/WASM）工作台：Word 双向编辑、PPT 结构透视、Office
            图表矢量渲染。100% 本地运行，无需 API Key。
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Tabs defaultValue="word">
          <TabsList className="mb-4">
            <TabsTrigger value="word">
              <FileText className="size-4" />
              Word
            </TabsTrigger>
            <TabsTrigger value="slides">
              <Presentation className="size-4" />
              幻灯片
            </TabsTrigger>
            <TabsTrigger value="charts">
              <LineChart className="size-4" />
              图表
            </TabsTrigger>
          </TabsList>
          <TabsContent value="word">
            <WordLab />
          </TabsContent>
          <TabsContent value="slides">
            <SlidesLab />
          </TabsContent>
          <TabsContent value="charts">
            <ChartsLab />
          </TabsContent>
        </Tabs>
      </main>
      <Toaster richColors position="top-center" />
    </div>
  )
}