import * as Domain from "@alchemy.run/domain";
import { PersonalLink } from "../personal-link/personal-link.aggregate.ts";
import { PersonalLinkCodeTaken, PersonalLinkIssued } from "./create-invitation.command.ts";
import { Invitation } from "./invitation.aggregate.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";
import { PersonalLinkReissued, ReissuePersonalLink } from "./reissue-personal-link.command.ts";

export class PersonalLinkReissue extends Domain.Decision(ReissuePersonalLink, {
  reads: { invitation: Invitation, link: PersonalLink },
  keyOf: (cmd) => ({ invitation: cmd.invitationId, link: cmd.code }),
  decide: ({ invitation, link }, cmd) => {
    if (invitation.state._tag !== "Created") {
      return new InvitationNotFound({ invitationId: cmd.invitationId });
    }
    if (link.state._tag !== "Unused") return new PersonalLinkCodeTaken({ code: cmd.code });
    return [
      invitation.record(new PersonalLinkReissued({ code: cmd.code })),
      link.record(new PersonalLinkIssued({ invitationId: cmd.invitationId })),
    ];
  },
}) {}
