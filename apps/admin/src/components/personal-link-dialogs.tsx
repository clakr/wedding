import { PersonalLinkCodeTaken } from "@wedding/domain/invitation/create-invitation.command";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@wedding/ui/components/alert-dialog";
import { Button } from "@wedding/ui/components/button";
import { FieldError } from "@wedding/ui/components/field";
import * as Schema from "effect/Schema";
import { useRef, useState, type ReactNode } from "react";
import {
  cancelPersonalLink,
  newCommandId,
  newReissue,
  reissuePersonalLink,
  type LinkChanged,
  type listInvitations,
  type Reissue,
} from "../admin-api";

type InvitationEntry = Awaited<ReturnType<typeof listInvitations>>[number];

interface LinkDialogProps {
  entry: InvitationEntry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: (result: LinkChanged) => Promise<void>;
}

function ConfirmLinkChange({
  open,
  onOpenChange,
  title,
  description,
  dismiss,
  confirm,
  pending,
  failure,
  run,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  dismiss: string;
  confirm: string;
  pending: string;
  failure: string;
  run: () => Promise<void>;
}) {
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async () => {
    setRunning(true);
    setFailed(false);
    try {
      await run();
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (running) return;
        if (!next) setFailed(false);
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed && <FieldError>{failure}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={running}>{dismiss}</AlertDialogCancel>
          <Button variant="destructive" disabled={running} onClick={() => void submit()}>
            {running ? pending : confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CancelLinkDialog({ entry, open, onOpenChange, onChanged }: LinkDialogProps) {
  // One commandId per confirmation, so a retry after a lost answer isn't sent twice.
  const commandId = useRef<Promise<string> | undefined>(undefined);
  const close = (next: boolean) => {
    if (!next) commandId.current = undefined;
    onOpenChange(next);
  };

  return (
    <ConfirmLinkChange
      open={open}
      onOpenChange={close}
      title="Cancel this link?"
      description={
        <>
          The RSVP and Hashtag links for {entry.label} stop working at once, even on devices that
          already opened them. You can reissue a new link later.
        </>
      }
      dismiss="Keep link"
      confirm="Cancel link"
      pending="Cancelling…"
      failure="Couldn't cancel the link. Try again."
      run={async () => {
        commandId.current ??= newCommandId().catch((error: unknown) => {
          commandId.current = undefined;
          throw error;
        });
        const result = await cancelPersonalLink({
          invitationId: entry.invitationId,
          commandId: await commandId.current,
        });
        close(false);
        await onChanged(result);
      }}
    />
  );
}

export function ReissueLinkDialog({ entry, open, onOpenChange, onChanged }: LinkDialogProps) {
  // The new code and commandId are made once per confirmation, so a retry keeps them.
  const attempt = useRef<Promise<Reissue> | undefined>(undefined);
  const close = (next: boolean) => {
    if (!next) attempt.current = undefined;
    onOpenChange(next);
  };

  return (
    <ConfirmLinkChange
      open={open}
      onOpenChange={close}
      title="Reissue this link?"
      description={
        entry.code === null ? (
          <>{entry.label} gets a new RSVP and Hashtag link. Send it to the Guests.</>
        ) : (
          <>
            {entry.label} gets a new RSVP and Hashtag link. The current one stops working at once,
            even on devices that already opened it. Send the new link to the Guests.
          </>
        )
      }
      dismiss="Not now"
      confirm="Reissue link"
      pending="Reissuing…"
      failure="Couldn't reissue the link. Try again."
      run={async () => {
        attempt.current ??= newReissue(entry.invitationId).catch((error: unknown) => {
          attempt.current = undefined;
          throw error;
        });
        try {
          const result = await reissuePersonalLink(await attempt.current);
          close(false);
          await onChanged(result);
        } catch (error) {
          // A code that is taken stays taken: the next try needs a new one.
          if (Schema.is(PersonalLinkCodeTaken)(error)) attempt.current = undefined;
          throw error;
        }
      }}
    />
  );
}
