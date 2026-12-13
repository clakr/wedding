import * as Domain from "@alchemy.run/domain";
import { CoupleAccess } from "../couple.middleware.ts";
import { GuestId } from "./guest.ts";
import { GuestNotFound } from "./guest-not-found.rejection.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class GuestRemoved extends Domain.Event(
  "GuestRemoved",
  { guestId: GuestId },
  {
    description:
      "The couple removed a Guest: they leave the form and the headcounts, and their past RSVPs stay in history. A removed plus-one's slot doesn't reopen.",
  },
) {}

export class LastGuestOnInvitation extends Domain.Rejection(
  "LastGuestOnInvitation",
  {},
  { httpApiStatus: 409, description: "An Invitation keeps at least one Guest." },
) {}

export class RemoveGuest extends Domain.Command(
  "RemoveGuest",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId, guestId: GuestId },
    events: [GuestRemoved],
    rejects: [InvitationNotFound, GuestNotFound, LastGuestOnInvitation],
  },
  { description: "Remove a Guest from an Invitation. Refused for its last Guest." },
) {}
