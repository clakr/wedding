import { IconArrowDown, IconArrowUp, IconArrowsSort } from "@tabler/icons-react";

const sortIcons = { asc: IconArrowUp, desc: IconArrowDown, none: IconArrowsSort } as const;

export function SortIcon({ sorted }: { sorted: false | "asc" | "desc" }) {
  const Icon = sortIcons[sorted || "none"];
  return <Icon data-icon="inline-end" />;
}

export const ariaSort = { asc: "ascending", desc: "descending" } as const;
