import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { CoupleAccess } from "../couple.middleware.ts";
import { InvitationId } from "../invitation/invitation.id.ts";
import { InvitationNotFound } from "../invitation/invitation-not-found.rejection.ts";
import { RsvpBook } from "./rsvp-book.projection.ts";
import { RsvpBookInvitation, RsvpBookStore, RsvpBookUnavailable } from "./rsvp-book-store.ts";

export class RsvpHistory extends Domain.Query(
  "RsvpHistory",
  {
    input: { invitationId: InvitationId },
    success: RsvpBookInvitation,
    waitsFor: [RsvpBook],
    middleware: [CoupleAccess],
    rejects: [InvitationNotFound, RsvpBookUnavailable],
  },
  {
    description:
      "One Invitation's Guests, with every RSVP submission and every message to the couple, newest first.",
  },
) {}

export const RsvpHistoryLive = RsvpHistory.toLayer(
  Effect.gen(function* () {
    const book = yield* RsvpBookStore;
    return Effect.fnUntraced(function* ({ invitationId }) {
      const invitation = yield* book.invitation(invitationId);
      if (Option.isNone(invitation)) return yield* new InvitationNotFound({ invitationId });
      return {
        ...invitation.value,
        submissions: [...invitation.value.submissions].reverse(),
        messages: [...invitation.value.messages].reverse(),
      };
    });
  }),
);
