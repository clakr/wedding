import { Button } from "@wedding/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@wedding/ui/components/tooltip";
import { cn } from "@wedding/ui/lib/utils";
import type { ComponentProps } from "react";

export function BlockedButton({
  reason,
  blocked,
  onClick,
  className,
  ...props
}: ComponentProps<typeof Button> & { reason: string; blocked: boolean }) {
  return (
    <Tooltip disabled={!blocked}>
      <TooltipTrigger
        render={
          <Button
            {...props}
            className={cn(blocked && "opacity-50", className)}
            aria-disabled={blocked || undefined}
            onClick={(...args) => {
              if (!blocked) onClick?.(...args);
            }}
          />
        }
      />
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}
