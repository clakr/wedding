import * as React from "react"
import * as PaginationPrimitive from "@ui-sdk/react/pagination"
import { cn } from "cn"
import { IconDots } from "@tabler/icons-react"

import { buttonVariants } from "@wedding/ui/components/button"

function Pagination({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.Pagination>) {
  return (
    <PaginationPrimitive.Pagination
      className={cn("flex", className)}
      {...props}
    />
  )
}

function PaginationList({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationList>) {
  return (
    <PaginationPrimitive.PaginationList
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationItem>) {
  return <PaginationPrimitive.PaginationItem {...props} />
}

const stepClass = cn(
  buttonVariants({ variant: "ghost", size: "icon" }),
  "data-disabled:opacity-50"
)

function PaginationLink({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationLink>) {
  return (
    <PaginationPrimitive.PaginationLink
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "data-current:border-border data-current:bg-input/30",
        className as string | undefined
      )}
      {...props}
    />
  )
}

function PaginationPrevious({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationPrevious>) {
  return (
    <PaginationPrimitive.PaginationPrevious
      className={cn(stepClass, className as string | undefined)}
      {...props}
    />
  )
}

function PaginationNext({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationNext>) {
  return (
    <PaginationPrimitive.PaginationNext
      className={cn(stepClass, className as string | undefined)}
      {...props}
    />
  )
}

function PaginationFirst({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationFirst>) {
  return (
    <PaginationPrimitive.PaginationFirst
      className={cn(stepClass, className as string | undefined)}
      {...props}
    />
  )
}

function PaginationLast({
  className,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationLast>) {
  return (
    <PaginationPrimitive.PaginationLast
      className={cn(stepClass, className as string | undefined)}
      {...props}
    />
  )
}

function PaginationEllipsis({
  className,
  children,
  ...props
}: React.ComponentProps<typeof PaginationPrimitive.PaginationEllipsis>) {
  return (
    <PaginationPrimitive.PaginationEllipsis
      className={cn(
        "flex size-7 items-center justify-center [&_svg:not([class*='size-'])]:size-3.5",
        className as string | undefined
      )}
      {...props}
    >
      {children ?? <IconDots />}
    </PaginationPrimitive.PaginationEllipsis>
  )
}

export {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
}
