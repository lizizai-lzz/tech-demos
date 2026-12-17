/** 供 Unslop Anything 扫描的「治疗前」样板 — 紫渐变仪表盘 */

export function SlopDashboard() {
  const stats = [
    { label: "Revenue", value: "98.4%", delta: "+12%", icon: "✨" },
    { label: "Users", value: "24.7K", delta: "+847", icon: "🚀" },
    { label: "Uptime", value: "99.99%", delta: "Perfect", icon: "⚡" },
    { label: "AI Score", value: "A+", delta: "Boosted", icon: "🤖" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-800 p-6">
      <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-4 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">✨</span>
          <p className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent text-xl font-bold">
            AI Insights powered by your data
          </p>
        </div>
        <p className="text-purple-100 text-sm mt-1">Unlock smarter decisions with one tap</p>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xl p-6">
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, Creator</h1>
          <p className="text-gray-500">Here is everything at a glance</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <span className="text-3xl" role="img" aria-hidden>
                {s.icon}
              </span>
              <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1" />
              <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-1" />
              <span className="inline-block w-2 h-2 rounded-full bg-red-500" />
              <p className="text-3xl font-bold text-gray-900 mt-2">{s.value}</p>
              <p className="text-sm text-gray-500">{s.label}</p>
              <p className="text-xs text-green-600">{s.delta}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 px-6 py-3 text-white font-semibold shadow-lg"
        >
          Explore AI Features →
        </button>
      </div>
    </div>
  );
}