import { PersonalLinkCodeTaken } from "@wedding/domain/invitation/create-invitation.command";
import * as Schema from "effect/Schema";
import {
  cancelPersonalLink,
  newCommandId,
  newReissue,
  reissuePersonalLink,
  type LinkChanged,
  type listInvitations,
} from "../admin-api";
import { ConfirmChange, useOncePerConfirmation } from "./confirm-change";

type InvitationEntry = Awaited<ReturnType<typeof listInvitations>>[number];

interface LinkDialogProps {
  entry: InvitationEntry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: (result: LinkChanged) => Promise<void>;
}

export function CancelLinkDialog({ entry, open, onOpenChange, onChanged }: LinkDialogProps) {
  const commandId = useOncePerConfirmation(newCommandId);
  const close = (next: boolean) => {
    if (!next) commandId.forget();
    onOpenChange(next);
  };

  return (
    <ConfirmChange
      open={open}
      onOpenChange={close}
      title="Cancel this link?"
      description={
        <>
          The RSVP and Hashtag links for {entry.label} stop working, even on devices that
          already opened them. You can reissue a new link later.
        </>
      }
      dismiss="Keep link"
      confirm="Cancel link"
      pending="Cancelling…"
      failure="Couldn't cancel the link. Try again."
      failureAs="toast"
      run={async () => {
        const result = await cancelPersonalLink({
          invitationId: entry.invitationId,
          commandId: await commandId.get(),
        });
        close(false);
        await onChanged(result);
      }}
    />
  );
}

export function ReissueLinkDialog({ entry, open, onOpenChange, onChanged }: LinkDialogProps) {
  const attempt = useOncePerConfirmation(() => newReissue(entry.invitationId));
  const close = (next: boolean) => {
    if (!next) attempt.forget();
    onOpenChange(next);
  };

  return (
    <ConfirmChange
      open={open}
      onOpenChange={close}
      title="Reissue this link?"
      description={
        entry.link._tag === "Cancelled" ? (
          <>{entry.label} gets a new RSVP and Hashtag link. Send it to the Guests.</>
        ) : (
          <>
            {entry.label} gets a new RSVP and Hashtag link. The current one stops working, even on
            devices that already opened it. Send the new link to the Guests.
          </>
        )
      }
      dismiss="Not now"
      confirm="Reissue link"
      pending="Reissuing…"
      failure="Couldn't reissue the link. Try again."
      failureAs="toast"
      run={async () => {
        try {
          const result = await reissuePersonalLink(await attempt.get());
          close(false);
          await onChanged(result);
        } catch (error) {
          if (Schema.is(PersonalLinkCodeTaken)(error)) attempt.forget();
          throw error;
        }
      }}
    />
  );
}
