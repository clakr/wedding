import {
  IconCalendarCheck,
  IconDots,
  IconHash,
  IconLinkOff,
  IconRefresh,
  IconUsers,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@wedding/ui/components/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import * as DateTime from "effect/DateTime";
import { useMemo, useRef, useState } from "react";
import type { LinkChanged, listInvitations } from "../admin-api";
import { matchesAllTerms } from "../table-search";
import { ariaSort, SortIcon } from "./sort-icon";
import { CancelLinkDialog, ReissueLinkDialog } from "./personal-link-dialogs";

type InvitationEntry = Awaited<ReturnType<typeof listInvitations>>[number];

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  tableMeta: metaHelper<{ websiteUrl: string; onLinkChanged: () => Promise<void> }>(),
});

/** The global filter runs once per row (via the label column) and searches the label and every Guest name. */
const matchesQuery: FilterFn<typeof features, InvitationEntry> = (row, _columnId, query: string) =>
  matchesAllTerms([row.original.label, ...row.original.guests], query);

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
      <RowActions
        entry={row.original}
        websiteUrl={table.options.meta?.websiteUrl ?? ""}
        onLinkChanged={table.options.meta?.onLinkChanged ?? (() => Promise.resolve())}
      />
    ),
  }),
]);

export function InvitationsTable({
  invitations,
  query,
  sorting,
  onSortingChange,
  websiteUrl,
  onLinkChanged,
}: {
  invitations: ReadonlyArray<InvitationEntry>;
  query: string;
  sorting: SortingState;
  onSortingChange: (updater: Updater<SortingState>) => void;
  websiteUrl: string;
  onLinkChanged: () => Promise<void>;
}) {
  const data = useMemo(() => [...invitations], [invitations]);
  const meta = useMemo(() => ({ websiteUrl, onLinkChanged }), [websiteUrl, onLinkChanged]);
  const table = useTable({
    features,
    columns,
    data,
    meta,
    getRowId: (entry) => entry.invitationId,
    state: { sorting, globalFilter: query },
    onSortingChange,
    globalFilterFn: matchesQuery,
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

type RowStatus = "copied" | "failed" | "pending";

const statusText: Record<RowStatus, string> = {
  copied: "Copied",
  failed: "Couldn't copy",
  pending: "Changed; it may take a moment to show",
};

function RowActions({
  entry,
  websiteUrl,
  onLinkChanged,
}: {
  entry: InvitationEntry;
  websiteUrl: string;
  onLinkChanged: () => Promise<void>;
}) {
  const { link } = entry;
  const [status, setStatus] = useState<RowStatus | undefined>(undefined);
  const [dialog, setDialog] = useState<"cancel" | "reissue" | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = (next: RowStatus, ms: number) => {
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(undefined), ms);
  };

  const copy = async (current: string, path: "rsvp" | "hashtag") => {
    const url = new URL(`/${path}/${current}`, websiteUrl).href;
    try {
      await navigator.clipboard.writeText(url);
      show("copied", 2000);
    } catch {
      window.prompt("Copy the link:", url);
      show("failed", 2000);
    }
  };

  const changed = async ({ listed }: LinkChanged) => {
    if (!listed) show("pending", 5000);
    await onLinkChanged();
  };

  const dialogProps = (kind: "cancel" | "reissue") => ({
    entry,
    open: dialog === kind,
    onOpenChange: (open: boolean) => setDialog(open ? kind : undefined),
    onChanged: changed,
  });

  return (
    <div className="flex items-center justify-end gap-2">
      <span role="status" className="text-xs text-muted-foreground">
        {status === undefined ? (link._tag === "Cancelled" ? "Link cancelled" : "") : statusText[status]}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${entry.label}`} />}>
          <IconDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuItem
              render={<Link to="/invitations/$invitationId" params={{ invitationId: entry.invitationId }} />}
            >
              <IconUsers />
              Edit Guests
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          {link._tag === "Active" && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={() => copy(link.code, "rsvp")}>
                  <IconCalendarCheck />
                  Copy RSVP link
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => copy(link.code, "hashtag")}>
                  <IconHash />
                  Copy Hashtag link
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setDialog("reissue")}>
              <IconRefresh />
              Reissue link
            </DropdownMenuItem>
            {link._tag === "Active" && (
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("cancel")}>
                <IconLinkOff />
                Cancel link
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReissueLinkDialog {...dialogProps("reissue")} />
      <CancelLinkDialog {...dialogProps("cancel")} />
    </div>
  );
}
