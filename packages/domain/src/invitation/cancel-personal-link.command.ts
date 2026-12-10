import * as Domain from "@alchemy.run/domain";
import { CoupleAccess } from "../couple.middleware.ts";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class PersonalLinkCancelled extends Domain.Event(
  "PersonalLinkCancelled",
  { code: PersonalLinkCode },
  { description: "The couple cancelled this Invitation's Personal link code: it opens nothing now." },
) {}

export class CancelPersonalLink extends Domain.Command(
  "CancelPersonalLink",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId },
    events: [PersonalLinkCancelled],
    rejects: [InvitationNotFound],
  },
  {
    description:
      "Cancel an Invitation's Personal link, so its code opens nothing, even on devices that already opened it. Does nothing if it is already cancelled.",
  },
) {}
