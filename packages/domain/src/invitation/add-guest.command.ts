import * as Domain from "@alchemy.run/domain";
import { CoupleAccess } from "../couple.middleware.ts";
import { Guest, GuestNameInput } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationFull } from "./invitation-full.rejection.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class GuestAdded extends Domain.Event(
  "GuestAdded",
  { guest: Guest },
  { description: "The couple added a named Guest to the Invitation, with a Guest id never used before." },
) {}

export class AddGuest extends Domain.Command(
  "AddGuest",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId, name: GuestNameInput },
    events: [GuestAdded],
    rejects: [InvitationNotFound, InvitationFull],
  },
  { description: "Add a named Guest to an Invitation. Refused once the Invitation holds 20 people." },
) {}
