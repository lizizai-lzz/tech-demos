/** 落地页 — 治疗前 */

export function SlopLanding() {
  return (
    <div className="min-h-screen bg-white">
      <section className="px-6 py-20 text-center bg-gradient-to-b from-indigo-50 to-white">
        <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">
          Next generation platform
        </p>
        <h1 className="mt-4 text-5xl font-extrabold bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
          Build faster. Ship smarter.
        </h1>
        <p className="mt-4 text-gray-600 max-w-xl mx-auto">
          Trusted by 10,000+ teams worldwide to accelerate their product journey.
        </p>
        <button
          type="button"
          className="mt-8 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-8 py-4 text-white text-lg font-bold shadow-xl"
        >
          Get Started Free
        </button>
        <div className="mt-16 grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {["⚡ Lightning fast", "🛡️ Enterprise ready", "🎨 Beautiful UI"].map((f) => (
            <div key={f} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
              <p className="text-lg font-semibold text-gray-900">{f}</p>
              <p className="text-gray-500 text-sm mt-2">Lorem ipsum dolor sit amet consectetur.</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}