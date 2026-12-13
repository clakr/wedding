import * as React from "react"
import {
  Timeline as TimelinePrimitive,
  TimelineConnector as TimelineConnectorPrimitive,
  TimelineDescription as TimelineDescriptionPrimitive,
  TimelineItem as TimelineItemPrimitive,
  TimelineMarker as TimelineMarkerPrimitive,
  TimelineTime as TimelineTimePrimitive,
  TimelineTitle as TimelineTitlePrimitive,
} from "@ui-sdk/react/timeline"
import { cn } from "cn"

function Timeline({
  className,
  ...props
}: React.ComponentProps<typeof TimelinePrimitive>) {
  return (
    <TimelinePrimitive
      className={cn(
        "group/timeline flex data-[orientation=vertical]:flex-col data-[orientation=horizontal]:flex-row",
        className
      )}
      {...props}
    />
  )
}

function TimelineItem({
  className,
  ...props
}: React.ComponentProps<typeof TimelineItemPrimitive>) {
  return (
    <TimelineItemPrimitive
      className={cn(
        "group/timeline-item relative flex min-w-0 flex-col gap-1 rounded-md ps-9 text-xs/relaxed outline-none not-last:pb-6 focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}

function TimelineMarker({
  className,
  ...props
}: React.ComponentProps<typeof TimelineMarkerPrimitive>) {
  return (
    <TimelineMarkerPrimitive
      className={cn(
        "absolute start-0 top-0 flex size-6 items-center justify-center rounded-full bg-muted text-foreground [&_svg]:size-3.5",
        className
      )}
      {...props}
    />
  )
}

function TimelineConnector({
  className,
  ...props
}: React.ComponentProps<typeof TimelineConnectorPrimitive>) {
  return (
    <TimelineConnectorPrimitive
      className={cn(
        "absolute start-[11px] top-8 bottom-2 w-0.5 bg-border group-last/timeline-item:hidden",
        className
      )}
      {...props}
    />
  )
}

function TimelineTime({
  className,
  ...props
}: React.ComponentProps<typeof TimelineTimePrimitive>) {
  return (
    <TimelineTimePrimitive
      className={cn("text-xs/relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

function TimelineTitle({
  className,
  ...props
}: React.ComponentProps<typeof TimelineTitlePrimitive>) {
  return (
    <TimelineTitlePrimitive
      className={cn("text-xs/relaxed font-medium", className)}
      {...props}
    />
  )
}

function TimelineDescription({
  className,
  ...props
}: React.ComponentProps<typeof TimelineDescriptionPrimitive>) {
  return (
    <TimelineDescriptionPrimitive
      className={cn("mt-1 min-w-0 text-xs/relaxed", className)}
      {...props}
    />
  )
}

export {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
}
