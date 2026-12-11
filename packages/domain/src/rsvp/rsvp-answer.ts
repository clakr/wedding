import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import { GuestId } from "../invitation/guest.ts";

export const DIETARY_NOTES_MAX_LENGTH = 200;
export const MESSAGE_TO_THE_COUPLE_MAX_LENGTH = 1000;

export const DietaryNotes = Schema.Trimmed.check(
  Schema.isMaxLength(DIETARY_NOTES_MAX_LENGTH, {
    message: `Keep dietary notes to ${DIETARY_NOTES_MAX_LENGTH} characters.`,
  }),
);

export const DietaryNotesInput = Schema.String.pipe(
  Schema.decodeTo(DietaryNotes, SchemaTransformation.trim()),
);

export const MessageToTheCouple = Schema.Trimmed.check(
  Schema.isMaxLength(MESSAGE_TO_THE_COUPLE_MAX_LENGTH, {
    message: `Keep the message to ${MESSAGE_TO_THE_COUPLE_MAX_LENGTH} characters.`,
  }),
);

export const MessageToTheCoupleInput = Schema.String.pipe(
  Schema.decodeTo(MessageToTheCouple, SchemaTransformation.trim()),
);

export const RsvpAnswer = Schema.Struct({
  guestId: GuestId,
  attending: Schema.Boolean,
  dietaryNotes: DietaryNotes,
});
export type RsvpAnswer = typeof RsvpAnswer.Type;

export const RsvpAnswerInput = Schema.Struct({
  guestId: GuestId,
  attending: Schema.Boolean,
  dietaryNotes: DietaryNotesInput,
});
