import * as Domain from "@alchemy.run/domain";
import { CoupleAccess } from "../couple.middleware.ts";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkCodeTaken, PersonalLinkIssued } from "./create-invitation.command.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";

export class PersonalLinkReissued extends Domain.Event(
  "PersonalLinkReissued",
  { code: PersonalLinkCode },
  { description: "The Invitation has a new Personal link code. Every older code opens nothing now." },
) {}

export class ReissuePersonalLink extends Domain.Command(
  "ReissuePersonalLink",
  {
    middleware: [CoupleAccess],
    input: { invitationId: InvitationId, code: PersonalLinkCode },
    events: [PersonalLinkReissued, PersonalLinkIssued],
    rejects: [InvitationNotFound, PersonalLinkCodeTaken],
  },
  {
    description:
      "Give an Invitation a new Personal link code, cancelled or not. Every older code stops opening it, even on devices that already opened it.",
  },
) {}
