import { IconPencil, IconTrash, IconUserMinus } from "@tabler/icons-react";
import {
  createColumnHelper,
  createPaginatedRowModel,
  metaHelper,
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type Updater,
} from "@tanstack/react-table";
import { Badge } from "@wedding/ui/components/badge";
import { Button } from "@wedding/ui/components/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import { useMemo } from "react";
import type { invitationDetails } from "../admin-api";
import { BlockedButton } from "./blocked-button";

type Details = Awaited<ReturnType<typeof invitationDetails>>;
export type Guest = Details["guests"][number];

export const GUESTS_PAGE_SIZE = 10;

export type GuestRow =
  | { readonly kind: "guest"; readonly guest: Guest }
  | { readonly kind: "slot"; readonly number: number };

export const guestRows = (guests: ReadonlyArray<Guest>, openPlusOneSlots: number): ReadonlyArray<GuestRow> => [
  ...guests.map((guest): GuestRow => ({ kind: "guest", guest })),
  ...Array.from({ length: openPlusOneSlots }, (_, index): GuestRow => ({ kind: "slot", number: index + 1 })),
];

const features = tableFeatures({
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  tableMeta: metaHelper<{
    lastGuest: boolean;
    onRename: (guest: Guest) => void;
    onRemove: (guest: Guest) => void;
    onWithdraw: () => void;
  }>(),
});

const helper = createColumnHelper<typeof features, GuestRow>();

const columns = helper.columns([
  helper.display({
    id: "name",
    header: "Name",
    cell: ({ row }) => {
      const entry = row.original;
      return entry.kind === "guest" ? (
        <span className="inline-flex flex-wrap items-center gap-2">
          {entry.guest.name}
          {entry.guest.plusOne && <Badge variant="secondary">Plus-one</Badge>}
        </span>
      ) : (
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">Open Plus-one slot</span>
          <Badge variant="outline">Not named yet</Badge>
        </span>
      );
    },
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const entry = row.original;
      const meta = table.options.meta;
      if (entry.kind === "slot") {
        return (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Withdraw an open Plus-one slot"
            onClick={() => meta?.onWithdraw()}
          >
            <IconUserMinus />
          </Button>
        );
      }
      return (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Rename ${entry.guest.name}`}
            onClick={() => meta?.onRename(entry.guest)}
          >
            <IconPencil />
          </Button>
          <BlockedButton
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${entry.guest.name}`}
            blocked={meta?.lastGuest ?? false}
            reason="An Invitation keeps at least one Guest."
            onClick={() => meta?.onRemove(entry.guest)}
          >
            <IconTrash />
          </BlockedButton>
        </div>
      );
    },
  }),
]);

export function GuestsTable({
  rows,
  pageIndex,
  onPageIndexChange,
  lastGuest,
  onRename,
  onRemove,
  onWithdraw,
}: {
  rows: ReadonlyArray<GuestRow>;
  pageIndex: number;
  onPageIndexChange: (pageIndex: number) => void;
  lastGuest: boolean;
  onRename: (guest: Guest) => void;
  onRemove: (guest: Guest) => void;
  onWithdraw: () => void;
}) {
  const data = useMemo(() => [...rows], [rows]);
  const meta = useMemo(
    () => ({ lastGuest, onRename, onRemove, onWithdraw }),
    [lastGuest, onRename, onRemove, onWithdraw],
  );
  const pagination: PaginationState = { pageIndex, pageSize: GUESTS_PAGE_SIZE };
  const table = useTable({
    features,
    columns,
    data,
    meta,
    getRowId: (entry) => (entry.kind === "guest" ? entry.guest.guestId : `slot-${entry.number}`),
    state: { pagination },
    onPaginationChange: (updater: Updater<PaginationState>) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;
      onPageIndexChange(next.pageIndex);
    },
    autoResetPageIndex: false,
  });

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead key={header.id}>
                {header.isPlaceholder ? null : <table.FlexRender header={header} />}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id} className={cell.column.id === "actions" ? "text-right" : "whitespace-normal"}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
