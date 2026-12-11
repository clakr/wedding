import * as Domain from "@alchemy.run/domain";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../personal-link/personal-link-not-found.rejection.ts";
import type { RsvpAnswer } from "../rsvp/rsvp-answer.ts";
import { isRsvpOpen } from "../rsvp/rsvp-deadline.ts";
import { CancelPersonalLink, PersonalLinkCancelled } from "./cancel-personal-link.command.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import { Guest } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel } from "./invitation-label.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";
import { PersonalLinkReissued } from "./reissue-personal-link.command.ts";
import {
  MessageToTheCoupleSent,
  RsvpDeadlinePassed,
  RsvpGuestsMismatch,
  RsvpSubmitted,
  SubmitRsvp,
} from "./submit-rsvp.command.ts";

export const InvitationState = Schema.Union([
  Schema.TaggedStruct("NotCreated", {}),
  Schema.TaggedStruct("Created", {
    label: InvitationLabel,
    guests: Schema.Array(Guest),
    code: Schema.NullOr(PersonalLinkCode),
  }),
]);

const answerPerGuest = (
  guests: ReadonlyArray<Guest>,
  answers: ReadonlyArray<RsvpAnswer>,
): Option.Option<ReadonlyArray<RsvpAnswer>> => {
  if (answers.length !== guests.length) return Option.none();
  const ordered: Array<RsvpAnswer> = [];
  for (const guest of guests) {
    const matching = answers.filter((answer) => answer.guestId === guest.guestId);
    const answer = matching[0];
    if (matching.length !== 1 || answer === undefined) return Option.none();
    ordered.push(answer.attending ? answer : { ...answer, dietaryNotes: "" });
  }
  return Option.some(ordered);
};

export class Invitation extends Domain.Aggregate(
  "Invitation",
  {
    id: InvitationId,
    state: InvitationState,
    initial: { _tag: "NotCreated" },
    commands: [CancelPersonalLink, SubmitRsvp],
    keyOf: (cmd) => cmd.invitationId,
    events: [InvitationCreated, PersonalLinkReissued],
    decide: {
      CancelPersonalLink: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (invitation.code === null) return [];
        return [new PersonalLinkCancelled({ code: invitation.code })];
      },
      SubmitRsvp: (invitation, cmd, { now }) => {
        if (invitation._tag !== "Created" || invitation.code !== cmd.code) return new PersonalLinkNotFound();
        if (!isRsvpOpen(now)) return new RsvpDeadlinePassed();
        const answers = answerPerGuest(invitation.guests, cmd.answers);
        if (Option.isNone(answers)) return new RsvpGuestsMismatch();
        const submitted = new RsvpSubmitted({ answers: answers.value });
        return cmd.message === "" ? [submitted] : [submitted, new MessageToTheCoupleSent({ message: cmd.message })];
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
      RsvpSubmitted: (s) => s,
      MessageToTheCoupleSent: (s) => s,
    },
  },
  { description: "One Invitation the couple sends: its Guests and its current Personal link code." },
) {}
