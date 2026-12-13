import { IconMail, IconMailOff, IconPlugConnectedX, IconPlus, IconRefresh, IconUserPlus } from "@tabler/icons-react";
import {
  createFileRoute,
  Link,
  stripSearchParams,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { INVITATION_CAPACITY } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { InvitationNotFound } from "@wedding/domain/invitation/invitation-not-found.rejection";
import { Button } from "@wedding/ui/components/button";
import { toast } from "@wedding/ui/components/toast";
import * as Schema from "effect/Schema";
import { useCallback, useState } from "react";
import {
  addGuest,
  allowPlusOneSlot,
  invitationDetails,
  newCommandId,
  removeGuest,
  renameGuest,
  withdrawPlusOneSlot,
} from "../admin-api";
import { BlockedButton } from "../components/blocked-button";
import { ConfirmChange, useOncePerConfirmation } from "../components/confirm-change";
import { GuestNameDialog } from "../components/guest-dialogs";
import { GuestsFooter } from "../components/guests-footer";
import { GUESTS_PAGE_SIZE, guestRows, GuestsTable, type Guest } from "../components/guests-table";
import { LoadFailure } from "../components/load-failure";
import { pageParam } from "../table-search";
import { useClampedPage } from "../use-clamped-page";

const SearchParams = Schema.Struct({ page: pageParam.schema });

export const Route = createFileRoute("/invitations/$invitationId")({
  validateSearch: Schema.toStandardSchemaV1(SearchParams),
  search: { middlewares: [stripSearchParams({ page: pageParam.default })] },
  loader: ({ params }) => invitationDetails(InvitationId.make(params.invitationId)),
  component: InvitationGuests,
  errorComponent: InvitationGuestsError,
});

type OpenDialog =
  | { readonly kind: "add" }
  | { readonly kind: "rename"; readonly guest: Guest }
  | { readonly kind: "remove"; readonly guest: Guest }
  | { readonly kind: "withdraw" };

const isNotFound = Schema.is(InvitationNotFound);

function InvitationGuestsError({ error }: ErrorComponentProps) {
  const router = useRouter();
  if (isNotFound(error)) {
    return (
      <main className="flex flex-1 flex-col">
        <LoadFailure
          icon={<IconMailOff />}
          title="Invitation not found"
          description="There's no Invitation at this address. It may have been removed."
          action={
            <Button render={<Link to="/" />}>
              <IconMail data-icon="inline-start" />
              See the Invitations
            </Button>
          }
        />
      </main>
    );
  }
  return (
    <main className="flex flex-1 flex-col">
      <LoadFailure
        icon={<IconPlugConnectedX />}
        title="Couldn't load the Guests"
        description="Something went wrong while loading this Invitation's Guests. Try again."
        action={
          <Button onClick={() => void router.invalidate()}>
            <IconRefresh data-icon="inline-start" />
            Try again
          </Button>
        }
      />
    </main>
  );
}

function InvitationGuests() {
  const { invitationId, label, guests, openPlusOneSlots } = Route.useLoaderData();
  const { page } = Route.useSearch();
  const router = useRouter();
  const navigate = useNavigate({ from: Route.fullPath });
  const [dialog, setDialog] = useState<OpenDialog | undefined>(undefined);
  const [allowing, setAllowing] = useState(false);
  const allowance = useOncePerConfirmation(newCommandId);
  const removal = useOncePerConfirmation(newCommandId);
  const withdrawal = useOncePerConfirmation(newCommandId);

  const people = guests.length + openPlusOneSlots;
  const full = people >= INVITATION_CAPACITY;
  const refresh = () => router.invalidate();

  const rows = guestRows(guests, openPlusOneSlots);
  const goToPage = useCallback(
    (next: number) => {
      void navigate({ search: (prev) => ({ ...prev, page: next }), replace: true });
    },
    [navigate],
  );
  const { currentPage } = useClampedPage({ total: rows.length, size: GUESTS_PAGE_SIZE, page, onPageChange: goToPage });

  const openRename = useCallback((guest: Guest) => setDialog({ kind: "rename", guest }), []);
  const openRemove = useCallback((guest: Guest) => setDialog({ kind: "remove", guest }), []);
  const openWithdraw = useCallback(() => setDialog({ kind: "withdraw" }), []);

  const closeDialog = (open: boolean) => {
    if (open) return;
    removal.forget();
    withdrawal.forget();
    setDialog(undefined);
  };

  const allowSlot = async () => {
    setAllowing(true);
    try {
      await allowPlusOneSlot({ invitationId, commandId: await allowance.get() });
      allowance.forget();
      await refresh();
    } catch {
      toast.error("Couldn't allow a Plus-one slot. Try again.");
    } finally {
      setAllowing(false);
    }
  };

  const fullReason = "The Invitation is full. Remove a Guest or withdraw a slot to make room.";

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="min-w-0 text-lg font-medium">{label}</h1>
        <div className="flex flex-wrap gap-2">
          <BlockedButton
            variant="outline"
            blocked={full}
            reason={fullReason}
            disabled={allowing}
            onClick={() => void allowSlot()}
          >
            <IconPlus data-icon="inline-start" />
            {allowing ? "Allowing…" : "Allow Plus-one slot"}
          </BlockedButton>
          <BlockedButton blocked={full} reason={fullReason} onClick={() => setDialog({ kind: "add" })}>
            <IconUserPlus data-icon="inline-start" />
            Add Guest
          </BlockedButton>
        </div>
      </div>
      <GuestsTable
        rows={rows}
        pageIndex={currentPage - 1}
        onPageIndexChange={(index) => goToPage(index + 1)}
        lastGuest={guests.length === 1}
        onRename={openRename}
        onRemove={openRemove}
        onWithdraw={openWithdraw}
      />
      <GuestsFooter people={people} page={currentPage} />

      <GuestNameDialog
        open={dialog?.kind === "add"}
        onOpenChange={closeDialog}
        title="Add a Guest"
        description={<>Add a named Guest to {label}. They get their own RSVP on the same Personal link.</>}
        initialName=""
        hint="Their name as the Guests should see it on the RSVP form."
        submit="Add Guest"
        pending="Adding…"
        failure="Couldn't add the Guest. Try again."
        save={async ({ name, commandId }) => {
          await addGuest({ invitationId, commandId, name });
          await refresh();
        }}
      />
      <GuestNameDialog
        open={dialog?.kind === "rename"}
        onOpenChange={closeDialog}
        title="Rename this Guest"
        description={
          dialog?.kind === "rename" && dialog.guest.plusOne ? (
            <>The Guests named this plus-one and can still rename them on the RSVP form until the deadline.</>
          ) : (
            <>Their RSVPs stay theirs.</>
          )
        }
        initialName={dialog?.kind === "rename" ? dialog.guest.name : ""}
        hint="Up to 80 characters. Spaces around it are trimmed."
        submit="Rename"
        pending="Renaming…"
        failure="Couldn't rename the Guest. Try again."
        save={async ({ name, commandId }) => {
          if (dialog?.kind !== "rename") return;
          await renameGuest({ invitationId, commandId, guestId: dialog.guest.guestId, name });
          await refresh();
        }}
      />
      <ConfirmChange
        open={dialog?.kind === "remove"}
        onOpenChange={closeDialog}
        title="Remove this Guest?"
        description={
          dialog?.kind === "remove" ? (
            <>
              {dialog.guest.name} leaves the Invitation, the RSVP form and the headcounts. Their past RSVPs stay in
              the history.
              {dialog.guest.plusOne && " Their Plus-one slot doesn't reopen; allow a new slot if the Guests may name someone else."}
            </>
          ) : null
        }
        dismiss="Keep Guest"
        confirm="Remove Guest"
        pending="Removing…"
        failure="Couldn't remove the Guest. Try again."
        run={async () => {
          if (dialog?.kind !== "remove") return;
          await removeGuest({ invitationId, commandId: await removal.get(), guestId: dialog.guest.guestId });
          closeDialog(false);
          await refresh();
        }}
      />
      <ConfirmChange
        open={dialog?.kind === "withdraw"}
        onOpenChange={closeDialog}
        title="Withdraw a Plus-one slot?"
        description={<>The Guests can no longer name a plus-one for it. Named plus-ones stay on the Invitation.</>}
        dismiss="Keep slot"
        confirm="Withdraw slot"
        pending="Withdrawing…"
        failure="Couldn't withdraw the slot. Try again."
        run={async () => {
          await withdrawPlusOneSlot({ invitationId, commandId: await withdrawal.get() });
          closeDialog(false);
          await refresh();
        }}
      />
    </main>
  );
}
