import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { InspectorSnapshot } from '@/lib/threertBridge'

interface InspectorDrawerProps {
  snapshot: InspectorSnapshot
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function InspectorDrawer({ snapshot, open, onOpenChange }: InspectorDrawerProps) {
  const json = useMemo(() => JSON.stringify(snapshot, null, 2), [snapshot])

  return (
    <>
      <Button variant="outline" size="sm" className="w-full" onClick={() => onOpenChange(true)}>
        ThreeRT Inspector
      </Button>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-[min(100vw,420px)] sm:max-w-md">
          <SheetHeader>
            <SheetTitle>ThreeRT Inspector</SheetTitle>
            <SheetDescription>
              SettingsDesc、SyncStats 与 RecordingEngine 最近调用
            </SheetDescription>
          </SheetHeader>
          <pre className="mt-4 max-h-[75vh] overflow-auto rounded-md border bg-muted/40 p-3 text-[10px] leading-relaxed">
            {json}
          </pre>
        </SheetContent>
      </Sheet>
    </>
  )
}