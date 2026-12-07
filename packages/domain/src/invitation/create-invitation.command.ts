import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { Guest, InvitationGuestsInput } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel, InvitationLabelInput } from "./invitation-label.ts";

export class InvitationCreated extends Domain.Event(
  "InvitationCreated",
  { label: InvitationLabel, guests: Schema.Array(Guest), code: PersonalLinkCode },
  { description: "The couple created an Invitation with its named Guests and Personal link code." },
) {}

export class PersonalLinkIssued extends Domain.Event(
  "PersonalLinkIssued",
  { invitationId: InvitationId },
  { description: "A Personal link code now opens this Invitation." },
) {}

export class InvitationAlreadyExists extends Domain.Rejection(
  "InvitationAlreadyExists",
  { invitationId: InvitationId },
  { description: "An Invitation with this id was already created." },
) {}

export class PersonalLinkCodeTaken extends Domain.Rejection(
  "PersonalLinkCodeTaken",
  { code: PersonalLinkCode },
  { description: "This Personal link code already belongs to an Invitation. Generate another." },
) {}

export class CreateInvitation extends Domain.Command(
  "CreateInvitation",
  {
    middleware: [CoupleAccess],
    input: {
      invitationId: InvitationId,
      label: InvitationLabelInput,
      guests: InvitationGuestsInput,
      code: PersonalLinkCode,
    },
    events: [InvitationCreated, PersonalLinkIssued],
    rejects: [InvitationAlreadyExists, PersonalLinkCodeTaken],
  },
  { description: "Create an Invitation for one or more named Guests, opened by a new Personal link code." },
) {}
