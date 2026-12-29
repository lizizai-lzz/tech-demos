import { useEffect, useRef } from 'react'
import type { GuidelineDoc } from '@/lib/citations'

export function CitationPassage({
  doc,
  activeId,
}: {
  doc: GuidelineDoc
  activeId: string | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!activeId || !containerRef.current) return
    const el = containerRef.current.querySelector(`[data-citation="${activeId}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeId])

  const parts: { text: string; anchorId?: string; active?: boolean }[] = []
  let cursor = 0
  const sorted = [...doc.anchors].sort((a, b) => a.start - b.start)
  for (const anchor of sorted) {
    if (anchor.start > cursor) {
      parts.push({ text: doc.passage.slice(cursor, anchor.start) })
    }
    parts.push({
      text: doc.passage.slice(anchor.start, anchor.end),
      anchorId: anchor.id,
      active: anchor.id === activeId,
    })
    cursor = anchor.end
  }
  if (cursor < doc.passage.length) {
    parts.push({ text: doc.passage.slice(cursor) })
  }

  return (
    <div ref={containerRef} className="citation-passage text-sm leading-relaxed text-foreground">
      {parts.map((part, idx) =>
        part.anchorId ? (
          <mark
            key={idx}
            data-citation={part.anchorId}
            className={part.active ? 'citation-active bg-transparent' : 'rounded-sm bg-muted/80'}
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        ),
      )}
    </div>
  )
}