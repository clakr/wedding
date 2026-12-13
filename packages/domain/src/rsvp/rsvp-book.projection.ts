import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import { GuestAdded } from "../invitation/add-guest.command.ts";
import { PlusOneSlotAllowed } from "../invitation/allow-plus-one-slot.command.ts";
import { InvitationCreated } from "../invitation/create-invitation.command.ts";
import { guestChangeOf } from "../invitation/guest-change.ts";
import { Invitation } from "../invitation/invitation.aggregate.ts";
import { GuestRemoved } from "../invitation/remove-guest.command.ts";
import { GuestRenamed } from "../invitation/rename-guest.command.ts";
import {
  MessageToTheCoupleSent,
  PlusOneNamed,
  PlusOneRenamed,
  RsvpSubmitted,
} from "../invitation/submit-rsvp.command.ts";
import { PlusOneSlotWithdrawn } from "../invitation/withdraw-plus-one-slot.command.ts";
import type { RsvpBookEntry } from "./rsvp-book-store.ts";
import { RsvpBookStore } from "./rsvp-book-store.ts";

export class RsvpBook extends Domain.Projection(
  "RsvpBook",
  {
    from: [Invitation],
    key: Invitation,
    on: [
      InvitationCreated,
      RsvpSubmitted,
      MessageToTheCoupleSent,
      PlusOneSlotAllowed,
      PlusOneSlotWithdrawn,
      GuestAdded,
      PlusOneNamed,
      GuestRenamed,
      PlusOneRenamed,
      GuestRemoved,
    ],
  },
  {
    description:
      "Keeps every Invitation's Guests, including the ones the couple removed, its open Plus-one slots, each RSVP submission and each message to the couple, for the RSVP page and the admin's RSVP list.",
  },
) {}

export const RsvpBookLive = RsvpBook.toLayer(
  Effect.gen(function* () {
    const store = yield* RsvpBookStore;
    return Effect.fnUntraced(function* (batch) {
      yield* store
        .record(
          batch.flatMap(({ key, event, envelope }): ReadonlyArray<RsvpBookEntry> => {
            const at = { invitationId: key.id, seq: envelope.seq };
            switch (event._tag) {
              case "InvitationCreated":
                return [{ _tag: "Invitation", ...at, label: event.label, guests: event.guests, createdAt: envelope.at }];
              case "RsvpSubmitted":
                return [{ _tag: "Submission", ...at, submittedAt: envelope.at, answers: event.answers }];
              case "MessageToTheCoupleSent":
                return [{ _tag: "Message", ...at, sentAt: envelope.at, message: event.message }];
              case "PlusOneSlotAllowed":
              case "PlusOneSlotWithdrawn":
                return [{ _tag: "OpenPlusOneSlots", ...at, openPlusOneSlots: event.openPlusOneSlots }];
              case "PlusOneNamed":
                return [
                  guestChangeOf(key.id, envelope.seq, event),
                  { _tag: "OpenPlusOneSlots", ...at, openPlusOneSlots: event.openPlusOneSlots },
                ];
              case "GuestAdded":
              case "GuestRenamed":
              case "PlusOneRenamed":
              case "GuestRemoved":
                return [guestChangeOf(key.id, envelope.seq, event)];
            }
          }),
        )
        .pipe(Effect.orDie);
    });
  }),
);
