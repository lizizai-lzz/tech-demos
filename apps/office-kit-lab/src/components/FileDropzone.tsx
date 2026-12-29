import { useCallback, useState } from 'react'
import { Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  accept: string
  onFile: (file: File) => void
  disabled?: boolean
}

export function FileDropzone({ label, accept, onFile, disabled }: Props) {
  const [active, setActive] = useState(false)

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0]
      if (file) onFile(file)
    },
    [onFile],
  )

  return (
    <label
      className={cn(
        'drop-zone cursor-pointer',
        active && 'drop-zone-active',
        disabled && 'pointer-events-none opacity-50',
      )}
      onDragOver={(e) => {
        e.preventDefault()
        setActive(true)
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(e) => {
        e.preventDefault()
        setActive(false)
        handleFiles(e.dataTransfer.files)
      }}
    >
      <Upload className="mb-2 size-5 opacity-70" aria-hidden />
      <span>{label}</span>
      <input
        type="file"
        className="sr-only"
        accept={accept}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
      />
    </label>
  )
}