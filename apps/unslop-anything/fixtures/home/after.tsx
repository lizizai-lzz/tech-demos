/** 手写对照 — 豆仓记事本首页 */

export function TreatedHome() {
  return (
    <div className="min-h-screen" style={{ background: "#f4f0e8", color: "#1a1714" }}>
      <div className="max-w-md mx-auto px-5 py-8">
        <p className="text-xs text-stone-500">豆仓 · 本周</p>
        <h1 className="text-2xl font-serif mt-1">还有 2 批豆子待烘焙</h1>
        <ul className="mt-6 divide-y divide-stone-300/60 border-t border-stone-300/60">
          <li className="py-3 flex justify-between items-baseline">
            <span>耶加 · 水洗</span>
            <button type="button" className="text-sm border-b border-stone-800">
              记烘焙曲线
            </button>
          </li>
          <li className="py-3 flex justify-between items-baseline">
            <span>危地 · 日晒</span>
            <span className="text-sm text-stone-600">明天排产</span>
          </li>
        </ul>
      </div>
    </div>
  );
}