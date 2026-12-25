import type { ComponentProps } from "react"
import { cn } from "cn"

function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cn("text-xs font-medium text-muted-foreground select-none", className)}
      {...props}
    />
  )
}

export { Label }