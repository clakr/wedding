import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import { InvitationCreated } from "../invitation/create-invitation.command.ts";
import { Invitation } from "../invitation/invitation.aggregate.ts";
import { MessageToTheCoupleSent, RsvpSubmitted } from "../invitation/submit-rsvp.command.ts";
import { RsvpBookStore } from "./rsvp-book-store.ts";

export class RsvpBook extends Domain.Projection(
  "RsvpBook",
  { from: [Invitation], key: Invitation, on: [InvitationCreated, RsvpSubmitted, MessageToTheCoupleSent] },
  {
    description:
      "Keeps every Invitation's Guests, each RSVP submission and each message to the couple, for the RSVP page and the admin's RSVP list.",
  },
) {}

export const RsvpBookLive = RsvpBook.toLayer(
  Effect.gen(function* () {
    const store = yield* RsvpBookStore;
    return Effect.fnUntraced(function* (batch) {
      yield* store
        .record(
          batch.map(({ key, event, envelope }) => {
            const at = { invitationId: key.id, seq: envelope.seq };
            switch (event._tag) {
              case "InvitationCreated":
                return {
                  _tag: "Invitation",
                  ...at,
                  label: event.label,
                  guests: event.guests,
                  createdAt: envelope.at,
                } as const;
              case "RsvpSubmitted":
                return { _tag: "Submission", ...at, submittedAt: envelope.at, answers: event.answers } as const;
              case "MessageToTheCoupleSent":
                return { _tag: "Message", ...at, sentAt: envelope.at, message: event.message } as const;
            }
          }),
        )
        .pipe(Effect.orDie);
    });
  }),
);
