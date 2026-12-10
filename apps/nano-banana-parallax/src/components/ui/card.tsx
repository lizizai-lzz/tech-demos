import type { ComponentProps } from "react"
import { cn } from "cn"

function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-xl bg-card/95 text-card-foreground ring-1 ring-foreground/10 backdrop-blur-md",
        className,
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-3 pb-2", className)} {...props} />
}

function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("text-sm font-semibold", className)} {...props} />
}

function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-3 pb-3", className)} {...props} />
}

export { Card, CardHeader, CardTitle, CardContent }