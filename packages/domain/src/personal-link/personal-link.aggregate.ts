import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { PersonalLinkIssued } from "../invitation/create-invitation.command.ts";
import { InvitationId } from "../invitation/invitation.id.ts";
import { PersonalLinkCode } from "./personal-link-code.ts";

export class PersonalLink extends Domain.Aggregate(
  "PersonalLink",
  {
    id: PersonalLinkCode,
    state: Schema.Union([
      Schema.TaggedStruct("Unused", {}),
      Schema.TaggedStruct("Issued", { invitationId: InvitationId }),
    ]),
    initial: { _tag: "Unused" },
    events: [PersonalLinkIssued],
    evolve: {
      PersonalLinkIssued: (_, e) => ({ _tag: "Issued" as const, invitationId: e.invitationId }),
    },
  },
  { description: "A Personal link code, claimed by at most one Invitation, so codes never repeat." },
) {}
