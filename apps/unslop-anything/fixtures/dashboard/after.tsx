/** 手写「治疗后」对照 — 不经过自动 treat */

export function TreatedDashboard() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0c1524", color: "#e8edf4" }}>
      <header className="border-b border-white/10 px-6 py-4">
        <h1 className="text-lg font-semibold tracking-tight">泊位控制台</h1>
        <p className="text-sm text-slate-400">3 条入库延迟 · 优先处理华东仓</p>
      </header>
      <main className="grid gap-3 p-6 max-w-2xl">
        <section className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-4 py-3">
          <p className="text-sm font-medium text-amber-200">延迟 · 订单 #8842</p>
          <p className="text-xs text-slate-400 mt-1">承运商未回传轨迹，已超 SLA 6 小时</p>
          <button type="button" className="mt-2 text-sm underline text-amber-100">
            致电值班调度
          </button>
        </section>
        <ul className="space-y-2 text-sm">
          <li className="flex justify-between border-b border-white/5 pb-2">
            <span>在途批次</span>
            <span className="tabular-nums text-slate-300">12</span>
          </li>
          <li className="flex justify-between border-b border-white/5 pb-2">
            <span>今日签收</span>
            <span className="tabular-nums text-slate-300">47</span>
          </li>
        </ul>
      </main>
    </div>
  );
}