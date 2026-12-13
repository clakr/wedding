import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { GuestId, GuestName } from "./guest.ts";
import { Invitation } from "./invitation.aggregate.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel } from "./invitation-label.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class InvitationDetails extends Domain.Query(
  "InvitationDetails",
  {
    input: { invitationId: InvitationId },
    success: Schema.Struct({
      invitationId: InvitationId,
      label: InvitationLabel,
      guests: Schema.Array(Schema.Struct({ guestId: GuestId, name: GuestName, plusOne: Schema.Boolean })),
      openPlusOneSlots: Schema.Int,
    }),
    middleware: [CoupleAccess],
    rejects: [InvitationNotFound],
  },
  {
    description:
      "One Invitation's Guests in order, marking named plus-ones, and its open Plus-one slots, as of its latest change: what the couple edits.",
  },
) {}

export const InvitationDetailsLive = InvitationDetails.toLayer(
  Effect.gen(function* () {
    const invitations = yield* Invitation;
    return Effect.fnUntraced(function* ({ invitationId }) {
      const invitation = yield* invitations.get(Invitation.ref(invitationId));
      if (invitation._tag !== "Created") return yield* new InvitationNotFound({ invitationId });
      return {
        invitationId,
        label: invitation.label,
        guests: invitation.guests,
        openPlusOneSlots: invitation.openPlusOneSlots,
      };
    });
  }),
);
