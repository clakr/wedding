import type { ReactNode } from "react";
import { EmptyState } from "./empty-state";

export function LoadFailure({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <EmptyState icon={icon} title={title} description={description} action={action} bordered={false} />
  );
}
