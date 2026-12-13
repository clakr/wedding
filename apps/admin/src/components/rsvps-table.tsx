import { IconHistory, IconSearch, IconX } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
  type FilterFn,
  type SortFn,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { Button } from "@wedding/ui/components/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import * as DateTime from "effect/DateTime";
import { useMemo } from "react";
import type { listRsvps } from "../admin-api";
import { matchesAllTerms } from "../table-search";
import { useClampedPage } from "../use-clamped-page";
import { sheetOpenedFromList } from "../use-dismiss-sheet";
import { EmptyState } from "./empty-state";
import { ListFooter } from "./list-footer";
import { ariaSort, SortIcon } from "./sort-icon";

export type GuestRsvpEntry = Awaited<ReturnType<typeof listRsvps>>["guests"][number];

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { text: sortFn_text, alphanumeric: sortFn_alphanumeric },
});

const answerText = (entry: GuestRsvpEntry) =>
  entry.rsvp === null ? "No RSVP yet" : entry.rsvp.attending ? "Attending" : "Declined";

const matchesQuery: FilterFn<typeof features, GuestRsvpEntry> = (row, _columnId, query: string) =>
  matchesAllTerms([row.original.label, row.original.name, row.original.rsvp?.dietaryNotes ?? ""], query);

const answerRank = (entry: GuestRsvpEntry) => (entry.rsvp === null ? 2 : entry.rsvp.attending ? 0 : 1);

const byAnswer: SortFn<typeof features, GuestRsvpEntry> = (a, b) =>
  answerRank(a.original) - answerRank(b.original) || a.original.label.localeCompare(b.original.label);

const lastRsvpFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const helper = createColumnHelper<typeof features, GuestRsvpEntry>();

const columns = helper.columns([
  helper.accessor("label", {
    id: "invitation",
    header: "Invitation",
    cell: ({ row }) => (
      <Button
        variant="link"
        size="sm"
        className="-ml-2"
        render={
          <Link
            to="/rsvps/$invitationId"
            params={{ invitationId: row.original.invitationId }}
            search={(prev) => prev}
            state={sheetOpenedFromList}
          />
        }
      >
        <IconHistory data-icon="inline-start" />
        {row.original.label}
      </Button>
    ),
  }),
  helper.accessor("name", { id: "guest", header: "Guest" }),
  helper.accessor(answerText, { id: "answer", header: "Answer", sortFn: byAnswer }),
  helper.accessor((entry) => entry.rsvp?.dietaryNotes ?? "", {
    id: "dietary",
    header: "Dietary notes",
    enableSorting: false,
  }),
  helper.accessor((entry) => (entry.rsvp === null ? 0 : DateTime.toEpochMillis(entry.rsvp.submittedAt)), {
    id: "lastRsvp",
    header: "Last RSVP",
    cell: (info) => (info.getValue() === 0 ? "" : lastRsvpFormat.format(info.getValue())),
  }),
]);

export function RsvpsTable({
  guests,
  query,
  sorting,
  onSortingChange,
  page,
  size,
  onPageChange,
  onSizeChange,
  onClearSearch,
}: {
  guests: ReadonlyArray<GuestRsvpEntry>;
  query: string;
  sorting: SortingState;
  onSortingChange: (updater: Updater<SortingState>) => void;
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  onClearSearch: () => void;
}) {
  const data = useMemo(() => [...guests], [guests]);
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (entry) => entry.guestId,
    state: { sorting, globalFilter: query },
    onSortingChange,
    globalFilterFn: matchesQuery,
    getColumnCanGlobalFilter: (column) => column.id === "invitation",
    enableSortingRemoval: false,
    enableMultiSort: false,
  });
  const matches = table.getRowModel().rows;
  const { pageCount, currentPage } = useClampedPage({ total: matches.length, size, page, onPageChange });
  const rows = matches.slice((currentPage - 1) * size, currentPage * size);

  if (matches.length === 0) {
    return (
      <>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          0 of {guests.length} Guests
        </p>
        <EmptyState
          icon={<IconSearch />}
          title="No matches"
          description={`No Guests match "${query}".`}
          action={
            <Button variant="outline" onClick={onClearSearch}>
              <IconX data-icon="inline-start" />
              Clear search
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {matches.length} of {guests.length} Guests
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
          {rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className={cell.column.id === "dietary" ? "whitespace-normal" : undefined}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ListFooter
        noun="Guests"
        total={matches.length}
        page={currentPage}
        pageCount={pageCount}
        size={size}
        onSizeChange={onSizeChange}
      />
    </>
  );
}
