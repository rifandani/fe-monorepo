'use client'

import { createContext, use } from "react"
import {
  ProgressBar as ProgressBarPrimitive,
  type ProgressBarProps,
  type ProgressBarRenderProps,
} from "react-aria-components/ProgressBar"
import { cn } from "cn"
import { cx } from "@/utils/primitive"

const ProgressBarContext = createContext<ProgressBarRenderProps | null>(null)

export function ProgressBar({ className, children, ...props }: ProgressBarProps) {
  return (
    <ProgressBarPrimitive
      data-slot="control"
      className={cx(
        "w-full",
        "[&>[data-slot=progress-bar-header]+[data-slot=progress-bar-track]]:mt-2",
        "[&>[data-slot=progress-bar-header]+[data-slot=progress-bar-track]]:mt-2",
        "[&>[data-slot=progress-bar-header]+[slot='description']]:mt-1",
        "[&>[slot='description']+[data-slot=progress-bar-track]]:mt-2",
        "[&>[data-slot=progress-bar-track]+[slot=description]]:mt-2",
        "[&>[data-slot=progress-bar-track]+[slot=errorMessage]]:mt-2",
        "*:data-[slot=progress-bar-header]:font-medium",
        className
      )}
      {...props}
    >
      {(values) => (
        <ProgressBarContext value={{ ...values }}>
          {typeof children === "function" ? children(values) : children}
        </ProgressBarContext>
      )}
    </ProgressBarPrimitive>
  )
}

export function ProgressBarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="progress-bar-header"
      className={cn(
        "flex items-center justify-between gap-x-2 *:first:min-w-0 *:first:truncate *:last:shrink-0",
        className
      )}
      {...props}
    />
  )
}

export function ProgressBarValue({
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children">) {
  const { valueText } = use(ProgressBarContext)!
  return (
    <span
      data-slot="progress-bar-value"
      className={cn("text-base/6 tabular-nums sm:text-sm/6", className)}
      {...props}
    >
      {valueText}
    </span>
  )
}

export function ProgressBarTrack({ className, ref, ...props }: React.ComponentProps<"div">) {
  const { isIndeterminate, percentage } = use(ProgressBarContext)!
  return (
    <span data-slot="progress-bar-track" className="relative block w-full">
      <style>{`
        @keyframes progress-slide {
          0% { transform: translateX(0) }
          50% { transform: translateX(calc(250% * var(--progress-dir, 1))) }
          100% { transform: translateX(0) }
        }
      `}</style>
      <div ref={ref} className="flex w-full items-center gap-x-2" {...props}>
        <div
          data-slot="progress-container"
          className={cn(
            "[--progress-content-bg:var(--color-primary)]",
            "relative h-1.5 w-full min-w-52 overflow-hidden rounded-full bg-(--progress-container-bg,var(--color-secondary)) outline-1 outline-transparent -outline-offset-1",
            className
          )}
        >
          {!isIndeterminate ? (
            <div
              data-slot="progress-content"
              className="absolute start-0 top-0 h-full w-full rounded-full bg-(--progress-content-bg) transition-transform duration-200 ease-linear motion-reduce:transition-none rtl:[--progress-dir:-1] forced-colors:bg-[Highlight]"
              style={{ transform: `translateX(calc(${(percentage ?? 0) - 100}% * var(--progress-dir, 1)))` }}
            />
          ) : (
            <div
              data-slot="progress-content"
              className="absolute start-0 top-0 h-full animate-[progress-slide_2000ms_ease-in-out_infinite] rounded-full bg-primary rtl:[--progress-dir:-1] forced-colors:bg-[Highlight]"
              style={{ width: "40%" }}
            />
          )}
        </div>
      </div>
    </span>
  )
}
