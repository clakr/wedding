import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../personal-link/personal-link-not-found.rejection.ts";
import {
  MessageToTheCouple,
  MessageToTheCoupleInput,
  RsvpAnswer,
  RsvpAnswerInput,
} from "../rsvp/rsvp-answer.ts";
import { guestCount } from "./guest.ts";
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

export class RsvpDeadlinePassed extends Domain.Rejection(
  "RsvpDeadlinePassed",
  {},
  { httpApiStatus: 409, description: "The RSVP deadline has passed: RSVPs can no longer be changed." },
) {}

export class RsvpGuestsMismatch extends Domain.Rejection(
  "RsvpGuestsMismatch",
  {},
  { httpApiStatus: 409, description: "Every Guest on the Invitation needs exactly one answer, and only they may answer." },
) {}

export class SubmitRsvp extends Domain.Command(
  "SubmitRsvp",
  {
    input: {
      invitationId: InvitationId,
      code: PersonalLinkCode,
      answers: Schema.Array(RsvpAnswerInput).check(...guestCount),
      message: MessageToTheCoupleInput,
    },
    events: [RsvpSubmitted, MessageToTheCoupleSent],
    rejects: [PersonalLinkNotFound, RsvpDeadlinePassed, RsvpGuestsMismatch],
  },
  {
    description:
      "Answer the RSVP for every Guest on the Invitation opened by this Personal link code, with an optional message to the couple. Refused from the RSVP deadline on.",
  },
) {}
