/** 手写对照 — 九面坊 */

export function TreatedLanding() {
  return (
    <div className="min-h-[420px]" style={{ background: "#1e3a5f", color: "#faf8f5" }}>
      <header className="px-6 py-10 max-w-lg mx-auto">
        <p className="text-sm text-sky-200/80">九面坊 · 周六现烤</p>
        <h1 className="text-3xl font-semibold mt-2 leading-snug">
          今日酸种还剩 14 个，黑麦吐司已售罄
        </h1>
        <form className="mt-8 flex flex-col gap-2" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="reserve" className="text-sm text-sky-100/90">
            预订下周六取货
          </label>
          <input
            id="reserve"
            type="email"
            placeholder="你的邮箱"
            className="rounded border border-sky-300/30 bg-sky-950/40 px-3 py-2 text-sm"
          />
          <button type="submit" className="mt-1 w-fit px-4 py-2 text-sm bg-amber-100 text-amber-950 rounded">
            提交预订
          </button>
        </form>
      </header>
    </div>
  );
}