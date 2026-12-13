import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@wedding/ui/components/empty";
import { cn } from "@wedding/ui/lib/utils";
import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
  bordered = true,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  bordered?: boolean;
}) {
  return (
    <Empty className={cn("min-h-64", bordered && "border")}>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action !== undefined && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
