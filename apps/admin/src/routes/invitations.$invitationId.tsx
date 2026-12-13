import {
  IconArrowLeft,
  IconPencil,
  IconPlus,
  IconTrash,
  IconUserMinus,
  IconUserPlus,
} from "@tabler/icons-react";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { INVITATION_CAPACITY } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { InvitationNotFound } from "@wedding/domain/invitation/invitation-not-found.rejection";
import { Badge } from "@wedding/ui/components/badge";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldError } from "@wedding/ui/components/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import * as Schema from "effect/Schema";
import { useState, type ReactNode } from "react";
import {
  addGuest,
  allowPlusOneSlot,
  invitationDetails,
  newCommandId,
  removeGuest,
  renameGuest,
  withdrawPlusOneSlot,
} from "../admin-api";
import { ConfirmChange, useOncePerConfirmation } from "../components/confirm-change";
import { GuestNameDialog } from "../components/guest-dialogs";

export const Route = createFileRoute("/invitations/$invitationId")({
  loader: ({ params }) => invitationDetails(InvitationId.make(params.invitationId)),
  component: InvitationGuests,
  errorComponent: InvitationGuestsError,
});

type Details = Awaited<ReturnType<typeof invitationDetails>>;
type Guest = Details["guests"][number];

type OpenDialog =
  | { readonly kind: "add" }
  | { readonly kind: "rename"; readonly guest: Guest }
  | { readonly kind: "remove"; readonly guest: Guest }
  | { readonly kind: "withdraw" };

const isNotFound = Schema.is(InvitationNotFound);

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="-ml-2 self-start" render={<Link to="/" />}>
        <IconArrowLeft data-icon="inline-start" />
        All Invitations
      </Button>
      <h1 className="text-lg font-medium">{title}</h1>
      {children}
    </main>
  );
}

function InvitationGuestsError({ error }: ErrorComponentProps) {
  const router = useRouter();
  if (isNotFound(error)) {
    return (
      <Page title="Guests">
        <p className="text-muted-foreground">There's no Invitation here.</p>
      </Page>
    );
  }
  return (
    <Page title="Guests">
      <Field>
        <FieldError>Couldn't load this Invitation's Guests.</FieldError>
        <Button className="self-start" onClick={() => void router.invalidate()}>
          Try again
        </Button>
      </Field>
    </Page>
  );
}

const slotsText = (count: number) => (count === 1 ? "1 open Plus-one slot" : `${count} open Plus-one slots`);

function InvitationGuests() {
  const { invitationId, label, guests, openPlusOneSlots } = Route.useLoaderData();
  const router = useRouter();
  const [dialog, setDialog] = useState<OpenDialog | undefined>(undefined);
  const [allowing, setAllowing] = useState(false);
  const [allowFailed, setAllowFailed] = useState(false);
  const allowance = useOncePerConfirmation(newCommandId);
  const removal = useOncePerConfirmation(newCommandId);
  const withdrawal = useOncePerConfirmation(newCommandId);

  const people = guests.length + openPlusOneSlots;
  const full = people >= INVITATION_CAPACITY;
  const refresh = () => router.invalidate();

  const closeDialog = (open: boolean) => {
    if (open) return;
    removal.forget();
    withdrawal.forget();
    setDialog(undefined);
  };

  const allowSlot = async () => {
    setAllowing(true);
    setAllowFailed(false);
    try {
      await allowPlusOneSlot({ invitationId, commandId: await allowance.get() });
      allowance.forget();
      await refresh();
    } catch {
      setAllowFailed(true);
    } finally {
      setAllowing(false);
    }
  };

  return (
    <Page title={label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {guests.length === 1 ? "1 Guest" : `${guests.length} Guests`} and {slotsText(openPlusOneSlots)}: {people} of{" "}
          {INVITATION_CAPACITY} places.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={full || allowing} onClick={() => void allowSlot()}>
            <IconPlus data-icon="inline-start" />
            {allowing ? "Allowing…" : "Allow Plus-one slot"}
          </Button>
          <Button disabled={full} onClick={() => setDialog({ kind: "add" })}>
            <IconUserPlus data-icon="inline-start" />
            Add Guest
          </Button>
        </div>
      </div>
      {allowFailed && <FieldError>Couldn't allow a Plus-one slot. Try again.</FieldError>}
      {full && (
        <p className="text-xs text-muted-foreground">
          The Invitation is full. Remove a Guest or withdraw a slot to make room.
        </p>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>
              <span className="sr-only">Kind</span>
            </TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {guests.map((guest) => (
            <TableRow key={guest.guestId}>
              <TableCell className="whitespace-normal">{guest.name}</TableCell>
              <TableCell>{guest.plusOne && <Badge variant="secondary">Plus-one</Badge>}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Rename ${guest.name}`}
                    onClick={() => setDialog({ kind: "rename", guest })}
                  >
                    <IconPencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${guest.name}`}
                    disabled={guests.length === 1}
                    onClick={() => setDialog({ kind: "remove", guest })}
                  >
                    <IconTrash />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {Array.from({ length: openPlusOneSlots }, (_, index) => (
            <TableRow key={`slot-${index + 1}`}>
              <TableCell className="text-muted-foreground">Open Plus-one slot</TableCell>
              <TableCell>
                <Badge variant="outline">Not named yet</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Withdraw an open Plus-one slot"
                  onClick={() => setDialog({ kind: "withdraw" })}
                >
                  <IconUserMinus />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {guests.length === 1 && (
        <p className="text-xs text-muted-foreground">An Invitation keeps at least one Guest.</p>
      )}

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
    </Page>
  );
}
