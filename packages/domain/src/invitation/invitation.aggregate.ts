import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { CancelPersonalLink, PersonalLinkCancelled } from "./cancel-personal-link.command.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import { Guest } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel } from "./invitation-label.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";
import { PersonalLinkReissued } from "./reissue-personal-link.command.ts";

export const InvitationState = Schema.Union([
  Schema.TaggedStruct("NotCreated", {}),
  Schema.TaggedStruct("Created", {
    label: InvitationLabel,
    guests: Schema.Array(Guest),
    /** The code that opens it now, or `null` once its link is cancelled. */
    code: Schema.NullOr(PersonalLinkCode),
  }),
]);

export class Invitation extends Domain.Aggregate(
  "Invitation",
  {
    id: InvitationId,
    state: InvitationState,
    initial: { _tag: "NotCreated" },
    commands: [CancelPersonalLink],
    keyOf: (cmd) => cmd.invitationId,
    events: [InvitationCreated, PersonalLinkReissued],
    decide: {
      CancelPersonalLink: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (invitation.code === null) return [];
        return [new PersonalLinkCancelled({ code: invitation.code })];
      },
    },
    evolve: {
      InvitationCreated: (_, e) => ({
        _tag: "Created" as const,
        label: e.label,
        guests: e.guests,
        code: e.code,
      }),
      PersonalLinkCancelled: (s) => (s._tag === "Created" ? { ...s, code: null } : s),
      PersonalLinkReissued: (s, e) => (s._tag === "Created" ? { ...s, code: e.code } : s),
    },
  },
  { description: "One Invitation the couple sends: its Guests and its current Personal link code." },
) {}
