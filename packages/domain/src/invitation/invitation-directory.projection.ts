import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import { GuestAdded } from "./add-guest.command.ts";
import { PersonalLinkCancelled } from "./cancel-personal-link.command.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import { guestChangeOf } from "./guest-change.ts";
import { Invitation } from "./invitation.aggregate.ts";
import { InvitationDirectoryStore } from "./invitation-directory-store.ts";
import { PersonalLinkReissued } from "./reissue-personal-link.command.ts";
import { GuestRemoved } from "./remove-guest.command.ts";
import { GuestRenamed } from "./rename-guest.command.ts";
import { PlusOneNamed, PlusOneRenamed } from "./submit-rsvp.command.ts";

export class InvitationDirectory extends Domain.Projection(
  "InvitationDirectory",
  {
    from: [Invitation],
    key: Invitation,
    on: [
      InvitationCreated,
      PersonalLinkCancelled,
      PersonalLinkReissued,
      GuestAdded,
      PlusOneNamed,
      GuestRenamed,
      PlusOneRenamed,
      GuestRemoved,
    ],
  },
  {
    description:
      "Keeps one row per Invitation, with its current Guests and Personal link code, for the admin's list and for opening Personal links.",
  },
) {}

export const InvitationDirectoryLive = InvitationDirectory.toLayer(
  Effect.gen(function* () {
    const store = yield* InvitationDirectoryStore;
    return Effect.fnUntraced(function* (batch) {
      yield* Effect.forEach(
        batch,
        ({ key, event, envelope }) => {
          switch (event._tag) {
            case "InvitationCreated":
              return store.put([
                {
                  invitationId: key.id,
                  seq: envelope.seq,
                  label: event.label,
                  guests: event.guests,
                  link: { _tag: "Active", code: event.code },
                  createdAt: envelope.at,
                },
              ]);
            case "PersonalLinkCancelled":
              return store.setLink(key.id, { _tag: "Cancelled" });
            case "PersonalLinkReissued":
              return store.setLink(key.id, { _tag: "Active", code: event.code });
            case "GuestAdded":
            case "PlusOneNamed":
            case "GuestRenamed":
            case "PlusOneRenamed":
            case "GuestRemoved":
              return store.changeGuests([guestChangeOf(key.id, envelope.seq, event)]);
          }
        },
        { discard: true },
      ).pipe(Effect.orDie);
    });
  }),
);
