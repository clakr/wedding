import { Tooltip, TooltipContent, TooltipTrigger } from "@wedding/ui/components/tooltip";
import { useLayoutEffect, useRef, useState } from "react";

export function TruncatedText({
  children,
  className = "",
  focusable = true,
}: {
  children: string;
  className?: string;
  focusable?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const measure = () => setTruncated(element.scrollWidth > element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children]);

  return (
    <Tooltip type="label" disabled={!truncated}>
      <TooltipTrigger render={<span ref={ref} tabIndex={truncated && focusable ? 0 : undefined} className={`block truncate ${className}`} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent className="break-words whitespace-normal">{children}</TooltipContent>
    </Tooltip>
  );
}
