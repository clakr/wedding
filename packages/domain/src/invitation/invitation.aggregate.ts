import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import { Guest } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel } from "./invitation-label.ts";

export const InvitationState = Schema.Union([
  Schema.TaggedStruct("NotCreated", {}),
  Schema.TaggedStruct("Created", {
    label: InvitationLabel,
    guests: Schema.Array(Guest),
    code: PersonalLinkCode,
  }),
]);

export class Invitation extends Domain.Aggregate(
  "Invitation",
  {
    id: InvitationId,
    state: InvitationState,
    initial: { _tag: "NotCreated" },
    events: [InvitationCreated],
    evolve: {
      InvitationCreated: (_, e) => ({
        _tag: "Created" as const,
        label: e.label,
        guests: e.guests,
        code: e.code,
      }),
    },
  },
  { description: "One Invitation the couple sends: its Guests and its current Personal link code." },
) {}
