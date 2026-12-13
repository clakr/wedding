import { GUEST_NAME_MAX_LENGTH, type GuestId } from "@wedding/domain/invitation/guest";
import type { PersonalLinkRsvps } from "@wedding/domain/rsvp/personal-link-rsvps.query";
import {
  DIETARY_NOTES_MAX_LENGTH,
  MESSAGE_TO_THE_COUPLE_MAX_LENGTH,
  type RsvpAnswer,
} from "@wedding/domain/rsvp/rsvp-answer";

export type RsvpSheet = (typeof PersonalLinkRsvps)["~result"];

export type Attending = "yes" | "no";

export interface AnswerValues {
  readonly attending: Attending | undefined;
  readonly dietaryNotes: string;
}

export interface SlotValues extends AnswerValues {
  readonly name: string;
}

export interface RsvpFormValues {
  readonly answers: ReadonlyMap<GuestId, AnswerValues>;
  readonly names: ReadonlyMap<GuestId, string>;
  readonly slots: ReadonlyArray<SlotValues>;
  readonly message: string;
}

export interface RsvpFormErrors {
  readonly answers: ReadonlyMap<string, string>;
  readonly message?: string;
  readonly form?: string;
}

export const noErrors: RsvpFormErrors = { answers: new Map() };

export const formError = (form: string): RsvpFormErrors => ({ answers: new Map(), form });

export const slotKey = (index: number) => `plus-one-${index + 1}`;

export const attendingField = (key: string) => `attending:${key}`;
export const dietaryNotesField = (key: string) => `dietary-notes:${key}`;
export const nameField = (key: string) => `name:${key}`;
export const MESSAGE_FIELD = "message";
export const SHOWN_FIELD = "shown";

export const describeShown = (sheet: RsvpSheet): string =>
  JSON.stringify({
    guests: sheet.guests.map((guest) => (guest.plusOne ? [guest.guestId, guest.name] : [guest.guestId])),
    slots: sheet.openPlusOneSlots,
  });

const emptySlot: SlotValues = { name: "", attending: undefined, dietaryNotes: "" };

export const initialValues = (sheet: RsvpSheet): RsvpFormValues => ({
  answers: new Map(
    sheet.guests.map((guest) => [
      guest.guestId,
      {
        attending: guest.rsvp === null ? undefined : guest.rsvp.attending ? "yes" : "no",
        dietaryNotes: guest.rsvp?.dietaryNotes ?? "",
      },
    ]),
  ),
  names: new Map(sheet.guests.filter((guest) => guest.plusOne).map((guest) => [guest.guestId, guest.name])),
  slots: Array.from({ length: sheet.openPlusOneSlots }, () => emptySlot),
  message: "",
});

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const readAnswer = (form: FormData, key: string): AnswerValues => {
  const attending = text(form, attendingField(key));
  return {
    attending: attending === "yes" || attending === "no" ? attending : undefined,
    dietaryNotes: attending === "no" ? "" : text(form, dietaryNotesField(key)),
  };
};

const answerError = (who: string, answer: AnswerValues): string | undefined => {
  if (answer.attending === undefined) return `Let us know whether ${who} can come.`;
  if (answer.dietaryNotes.trim().length > DIETARY_NOTES_MAX_LENGTH) {
    return `Keep dietary notes to ${DIETARY_NOTES_MAX_LENGTH} characters.`;
  }
  return undefined;
};

const nameTooLong = `Keep each name to ${GUEST_NAME_MAX_LENGTH} characters.`;

export interface RsvpSubmission {
  readonly answers: ReadonlyArray<RsvpAnswer>;
  readonly newPlusOnes: ReadonlyArray<{ readonly name: string; readonly attending: boolean; readonly dietaryNotes: string }>;
  readonly plusOneNames: ReadonlyArray<{ readonly guestId: GuestId; readonly name: string }>;
}

export type ReadForm =
  | ({ readonly _tag: "Valid"; readonly values: RsvpFormValues } & RsvpSubmission)
  | { readonly _tag: "Invalid"; readonly values: RsvpFormValues; readonly errors: RsvpFormErrors }
  | { readonly _tag: "Stale"; readonly values: RsvpFormValues };

export const readRsvpForm = (form: FormData, sheet: RsvpSheet): ReadForm => {
  if (text(form, SHOWN_FIELD) !== describeShown(sheet)) return { _tag: "Stale", values: initialValues(sheet) };
  const values: RsvpFormValues = {
    answers: new Map(sheet.guests.map((guest) => [guest.guestId, readAnswer(form, guest.guestId)])),
    names: new Map(
      sheet.guests.filter((guest) => guest.plusOne).map((guest) => [guest.guestId, text(form, nameField(guest.guestId))]),
    ),
    slots: Array.from({ length: sheet.openPlusOneSlots }, (_, index) => ({
      ...readAnswer(form, slotKey(index)),
      name: text(form, nameField(slotKey(index))),
    })),
    message: text(form, MESSAGE_FIELD),
  };
  const errors = new Map<string, string>();
  const answers: Array<RsvpAnswer> = [];
  const plusOneNames: Array<{ guestId: GuestId; name: string }> = [];
  for (const guest of sheet.guests) {
    const answer = values.answers.get(guest.guestId) ?? { attending: undefined, dietaryNotes: "" };
    const name = guest.plusOne ? (values.names.get(guest.guestId) ?? "").trim() : guest.name;
    const error = !guest.plusOne
      ? answerError(guest.name, answer)
      : name === ""
        ? `Enter a name for this plus-one. If they can't come, answer "Can't attend".`
        : name.length > GUEST_NAME_MAX_LENGTH
          ? nameTooLong
          : answerError(name, answer);
    if (error !== undefined) {
      errors.set(guest.guestId, error);
      continue;
    }
    answers.push({ guestId: guest.guestId, attending: answer.attending === "yes", dietaryNotes: answer.dietaryNotes.trim() });
    if (guest.plusOne && name !== guest.name) plusOneNames.push({ guestId: guest.guestId, name });
  }
  const newPlusOnes = values.slots.flatMap((slot, index) => {
    const name = slot.name.trim();
    if (name === "") return [];
    const error = name.length > GUEST_NAME_MAX_LENGTH ? nameTooLong : answerError(name, slot);
    if (error !== undefined) {
      errors.set(slotKey(index), error);
      return [];
    }
    return [{ name, attending: slot.attending === "yes", dietaryNotes: slot.dietaryNotes.trim() }];
  });
  const message =
    values.message.trim().length > MESSAGE_TO_THE_COUPLE_MAX_LENGTH
      ? `Keep the message to ${MESSAGE_TO_THE_COUPLE_MAX_LENGTH} characters.`
      : undefined;
  if (errors.size > 0 || message !== undefined) {
    return { _tag: "Invalid", values, errors: { answers: errors, ...(message === undefined ? {} : { message }) } };
  }
  return { _tag: "Valid", values, answers, newPlusOnes, plusOneNames };
};
