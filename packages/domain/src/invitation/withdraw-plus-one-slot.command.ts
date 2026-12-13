import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class PlusOneSlotWithdrawn extends Domain.Event(
  "PlusOneSlotWithdrawn",
  { openPlusOneSlots: Schema.Int },
  { description: "The couple withdrew an open Plus-one slot. Carries how many slots are open now." },
) {}

export class NoOpenPlusOneSlot extends Domain.Rejection(
  "NoOpenPlusOneSlot",
  {},
  { httpApiStatus: 409, description: "The Invitation has no open Plus-one slot to withdraw." },
) {}

export class WithdrawPlusOneSlot extends Domain.Command(
  "WithdrawPlusOneSlot",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId },
    events: [PlusOneSlotWithdrawn],
    rejects: [InvitationNotFound, NoOpenPlusOneSlot],
  },
  { description: "Withdraw one open Plus-one slot from an Invitation. Named plus-ones are Guests: remove them instead." },
) {}
