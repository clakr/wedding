import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../personal-link/personal-link-not-found.rejection.ts";
import {
  DietaryNotesInput,
  MessageToTheCouple,
  MessageToTheCoupleInput,
  RsvpAnswer,
  RsvpAnswerInput,
} from "../rsvp/rsvp-answer.ts";
import { Guest, GuestId, GuestName, GuestNameInput, guestCount, INVITATION_CAPACITY } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";

export class RsvpSubmitted extends Domain.Event(
  "RsvpSubmitted",
  { answers: Schema.Array(RsvpAnswer) },
  {
    description:
      "The Invitation's Guests answered: one RSVP per Guest, in the Invitation's order. The latest submission is each Guest's current RSVP.",
  },
) {}

export class MessageToTheCoupleSent extends Domain.Event(
  "MessageToTheCoupleSent",
  { message: MessageToTheCouple },
  { description: "The Invitation's Guests sent the couple a message alongside their RSVPs." },
) {}

export class PlusOneNamed extends Domain.Event(
  "PlusOneNamed",
  { guest: Guest, openPlusOneSlots: Schema.Int },
  {
    description:
      "The Guests named a plus-one for an open Plus-one slot when submitting their RSVP: the plus-one is now a Guest, with a Guest id never used before. Carries how many slots are still open.",
  },
) {}

export class PlusOneRenamed extends Domain.Event(
  "PlusOneRenamed",
  { guestId: GuestId, name: GuestName },
  { description: "The Guests renamed a plus-one they named, when submitting their RSVP." },
) {}

export class RsvpDeadlinePassed extends Domain.Rejection(
  "RsvpDeadlinePassed",
  {},
  { httpApiStatus: 409, description: "The RSVP deadline has passed: RSVPs can no longer be changed." },
) {}

export class RsvpGuestsMismatch extends Domain.Rejection(
  "RsvpGuestsMismatch",
  {},
  {
    httpApiStatus: 409,
    description:
      "Every Guest on the Invitation needs exactly one answer, and only they may answer. Only open Plus-one slots can be named, and only named plus-ones renamed.",
  },
) {}

export const NewPlusOneInput = Schema.Struct({
  name: GuestNameInput,
  attending: Schema.Boolean,
  dietaryNotes: DietaryNotesInput,
});

export const PlusOneNameInput = Schema.Struct({ guestId: GuestId, name: GuestNameInput });

export class SubmitRsvp extends Domain.Command(
  "SubmitRsvp",
  {
    input: {
      invitationId: InvitationId,
      code: PersonalLinkCode,
      answers: Schema.Array(RsvpAnswerInput).check(...guestCount),
      newPlusOnes: Schema.Array(NewPlusOneInput)
        .check(Schema.isMaxLength(INVITATION_CAPACITY))
        .pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
      plusOneNames: Schema.Array(PlusOneNameInput)
        .check(Schema.isMaxLength(INVITATION_CAPACITY))
        .pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
      message: MessageToTheCoupleInput,
    },
    events: [PlusOneNamed, PlusOneRenamed, RsvpSubmitted, MessageToTheCoupleSent],
    rejects: [PersonalLinkNotFound, RsvpDeadlinePassed, RsvpGuestsMismatch],
  },
  {
    description:
      "Answer the RSVP for every Guest on the Invitation opened by this Personal link code, with an optional message to the couple. Open Plus-one slots may be named, each with the new Guest's answer, and named plus-ones renamed. Refused from the RSVP deadline on.",
  },
) {}
