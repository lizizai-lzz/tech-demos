type Schematic = 'chest' | 'renal' | 'hypertension'

export function SchematicDiagram({ kind }: { kind: Schematic }) {
  const label =
    kind === 'chest'
      ? '胸廓示意（原创几何图 · 非真实患者影像）'
      : kind === 'renal'
        ? '肾脏/检验示意（原创 · 非真实影像）'
        : '血压监测示意（原创 · 非真实影像）'

  return (
    <div className="rounded-lg border border-dashed border-amber-500/60 bg-amber-50/40 p-3">
      <p className="mb-2 text-xs font-medium text-amber-800">{label}</p>
      <svg viewBox="0 0 200 140" className="mx-auto h-36 w-full max-w-[220px]" aria-hidden>
        {kind === 'chest' && (
          <>
            <ellipse cx="100" cy="70" rx="70" ry="55" fill="#e0f2fe" stroke="#0284c7" />
            <path d="M70 55 Q100 90 130 55" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
            <text x="100" y="125" textAnchor="middle" fontSize="10" fill="#64748b">
              示意缺血区域标注
            </text>
          </>
        )}
        {kind === 'renal' && (
          <>
            <path
              d="M60 80 C55 50 75 35 95 50 C105 60 105 75 95 90 C80 105 65 95 60 80 Z"
              fill="#fce7f3"
              stroke="#db2777"
            />
            <path
              d="M140 80 C145 50 125 35 105 50 C95 60 95 75 105 90 C120 105 135 95 140 80 Z"
              fill="#fce7f3"
              stroke="#db2777"
            />
            <line x1="100" y1="40" x2="100" y2="100" stroke="#94a3b8" strokeDasharray="3 3" />
            <text x="100" y="125" textAnchor="middle" fontSize="10" fill="#64748b">
              肌酐 / eGFR 示意
            </text>
          </>
        )}
        {kind === 'hypertension' && (
          <>
            <rect x="70" y="30" width="60" height="80" rx="8" fill="#f1f5f9" stroke="#475569" />
            <rect x="95" y="45" width="10" height="50" fill="#ef4444" opacity="0.8" />
            <line x1="75" y1="110" x2="125" y2="110" stroke="#334155" />
            <text x="100" y="125" textAnchor="middle" fontSize="10" fill="#64748b">
              152/96 示意读数
            </text>
          </>
        )}
      </svg>
    </div>
  )
}