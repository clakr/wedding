import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationFull } from "./invitation-full.rejection.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class PlusOneSlotAllowed extends Domain.Event(
  "PlusOneSlotAllowed",
  { openPlusOneSlots: Schema.Int },
  { description: "The couple allowed one more Plus-one slot. Carries how many slots are open now." },
) {}

export class AllowPlusOneSlot extends Domain.Command(
  "AllowPlusOneSlot",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId },
    events: [PlusOneSlotAllowed],
    rejects: [InvitationNotFound, InvitationFull],
  },
  {
    description:
      "Allow one more Plus-one slot on an Invitation, for its Guests to name when they submit their RSVP. Refused once the Invitation holds 20 people.",
  },
) {}
