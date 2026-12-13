import * as Domain from "@alchemy.run/domain";
import { CoupleAccess } from "../couple.middleware.ts";
import { GuestId, GuestName, GuestNameInput } from "./guest.ts";
import { GuestNotFound } from "./guest-not-found.rejection.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class GuestRenamed extends Domain.Event(
  "GuestRenamed",
  { guestId: GuestId, name: GuestName },
  { description: "The couple renamed a Guest. Their RSVPs stay theirs." },
) {}

export class RenameGuest extends Domain.Command(
  "RenameGuest",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId, guestId: GuestId, name: GuestNameInput },
    events: [GuestRenamed],
    rejects: [InvitationNotFound, GuestNotFound],
  },
  { description: "Rename any Guest on an Invitation, a named plus-one too. Does nothing if the name is unchanged." },
) {}
