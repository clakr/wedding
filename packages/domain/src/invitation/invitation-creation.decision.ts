import * as Domain from "@alchemy.run/domain";
import { PersonalLink } from "../personal-link/personal-link.aggregate.ts";
import {
  CreateInvitation,
  InvitationAlreadyExists,
  InvitationCreated,
  PersonalLinkCodeTaken,
  PersonalLinkIssued,
} from "./create-invitation.command.ts";
import { GuestId } from "./guest.ts";
import { Invitation } from "./invitation.aggregate.ts";

export class InvitationCreation extends Domain.Decision(CreateInvitation, {
  reads: { invitation: Invitation, link: PersonalLink },
  keyOf: (cmd) => ({ invitation: cmd.invitationId, link: cmd.code }),
  decide: ({ invitation, link }, cmd) => {
    if (invitation.state._tag !== "NotCreated") {
      return new InvitationAlreadyExists({ invitationId: cmd.invitationId });
    }
    if (link.state._tag !== "Unused") return new PersonalLinkCodeTaken({ code: cmd.code });
    return [
      invitation.record(
        new InvitationCreated({
          label: cmd.label,
          guests: cmd.guests.map((name, index) => ({
            guestId: GuestId.make(`${cmd.invitationId}.${index + 1}`),
            name,
          })),
          code: cmd.code,
        }),
      ),
      link.record(new PersonalLinkIssued({ invitationId: cmd.invitationId })),
    ];
  },
}) {}
