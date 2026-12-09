import { IconArrowDown, IconArrowUp, IconArrowsSort, IconCalendarCheck, IconDots, IconHash } from "@tabler/icons-react";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  metaHelper,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type FilterFn,
  type SortFn,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { Button } from "@wedding/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@wedding/ui/components/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import * as DateTime from "effect/DateTime";
import { useMemo, useRef, useState } from "react";
import type { listInvitations } from "../admin-api";

type InvitationEntry = Awaited<ReturnType<typeof listInvitations>>[number];

const searchable = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  tableMeta: metaHelper<{ websiteUrl: string }>(),
});

/** The global filter runs once per row (via the label column) and searches the label and every Guest name. */
const matchesAllTerms: FilterFn<typeof features, InvitationEntry> = (row, _columnId, query: string) => {
  const text = searchable([row.original.label, ...row.original.guests].join(" "));
  return searchable(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => text.includes(term));
};

const byGuestCount: SortFn<typeof features, InvitationEntry> = (a, b) =>
  a.original.guests.length - b.original.guests.length || a.original.label.localeCompare(b.original.label);

const createdFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const helper = createColumnHelper<typeof features, InvitationEntry>();

const columns = helper.columns([
  helper.accessor("label", { id: "label", header: "Label" }),
  helper.accessor((entry) => entry.guests.join(", "), {
    id: "guests",
    header: "Guests",
    sortFn: byGuestCount,
  }),
  helper.accessor((entry) => DateTime.toEpochMillis(entry.createdAt), {
    id: "created",
    header: "Created",
    cell: (info) => createdFormat.format(info.getValue()),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row, table }) => (
      <RowActions entry={row.original} websiteUrl={table.options.meta?.websiteUrl ?? ""} />
    ),
  }),
]);

const sortIcons = { asc: IconArrowUp, desc: IconArrowDown, none: IconArrowsSort } as const;

function SortIcon({ sorted }: { sorted: false | "asc" | "desc" }) {
  const Icon = sortIcons[sorted || "none"];
  return <Icon data-icon="inline-end" />;
}

const ariaSort = { asc: "ascending", desc: "descending" } as const;

export function InvitationsTable({
  invitations,
  query,
  sorting,
  onSortingChange,
  websiteUrl,
}: {
  invitations: ReadonlyArray<InvitationEntry>;
  query: string;
  sorting: SortingState;
  onSortingChange: (updater: Updater<SortingState>) => void;
  websiteUrl: string;
}) {
  const data = useMemo(() => [...invitations], [invitations]);
  const meta = useMemo(() => ({ websiteUrl }), [websiteUrl]);
  const table = useTable({
    features,
    columns,
    data,
    meta,
    getRowId: (entry) => entry.invitationId,
    state: { sorting, globalFilter: query },
    onSortingChange,
    globalFilterFn: matchesAllTerms,
    getColumnCanGlobalFilter: (column) => column.id === "label",
    enableSortingRemoval: false,
    enableMultiSort: false,
  });
  const rows = table.getRowModel().rows;

  return (
    <>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {rows.length} of {invitations.length} Invitations
      </p>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const column = header.column;
                const sorted = column.getIsSorted();
                return (
                  <TableHead key={header.id} aria-sort={sorted ? ariaSort[sorted] : undefined}>
                    {header.isPlaceholder ? null : column.getCanSort() ? (
                      <Button variant="ghost" size="sm" className="-ml-2" onClick={column.getToggleSortingHandler()}>
                        <table.FlexRender header={header} />
                        <SortIcon sorted={sorted} />
                      </Button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No Invitations found.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className={cell.column.id === "actions" ? "text-right" : undefined}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </>
  );
}

function RowActions({ entry, websiteUrl }: { entry: InvitationEntry; websiteUrl: string }) {
  const [status, setStatus] = useState<"copied" | "failed" | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const copy = async (path: "rsvp" | "hashtag") => {
    const url = new URL(`/${path}/${entry.code}`, websiteUrl).href;
    let result: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      result = "failed";
      window.prompt("Copy the link:", url);
    }
    setStatus(result);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(undefined), 2000);
  };

  return (
    <div className="flex items-center justify-end gap-2">
      <span role="status" className="text-xs text-muted-foreground">
        {status === "copied" ? "Copied" : status === "failed" ? "Couldn't copy" : ""}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${entry.label}`} />}>
          <IconDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => copy("rsvp")}>
              <IconCalendarCheck />
              Copy RSVP link
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => copy("hashtag")}>
              <IconHash />
              Copy Hashtag link
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
