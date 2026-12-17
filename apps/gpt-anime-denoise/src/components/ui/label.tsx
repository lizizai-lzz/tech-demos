import type { ComponentProps } from 'react'
import { cn } from 'cn'

function Label({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      className={cn('text-sm font-medium leading-none select-none', className)}
      {...props}
    />
  )
}

export { Label }