import { GuestApi } from "@wedding/domain/guest-api.api";
import { GUEST_NAME_MAX_LENGTH, type GuestId } from "@wedding/domain/invitation/guest";
import type { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import {
  DIETARY_NOTES_MAX_LENGTH,
  MESSAGE_TO_THE_COUPLE_MAX_LENGTH,
  type RsvpAnswer,
} from "@wedding/domain/rsvp/rsvp-answer";
import { isRsvpOpen, RSVP_LAST_OPEN_INSTANT, RSVP_TIME_ZONE } from "@wedding/domain/rsvp/rsvp-deadline";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { askGuestApiAboutCode, GuestApiClient } from "./personal-link.ts";

export const loadRsvpSheet = (code: string) =>
  askGuestApiAboutCode(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      return yield* api.PersonalLinkRsvps({ code });
    }),
  );

export type RsvpSheet = Extract<Awaited<ReturnType<typeof loadRsvpSheet>>, { _tag: "Opened" }>["value"];

export const rsvpIsOpen = () => isRsvpOpen(DateTime.nowUnsafe());

const inPhilippineTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: RSVP_TIME_ZONE,
});

export const formatPhilippineTime = (at: DateTime.DateTime) =>
  `${inPhilippineTime.format(DateTime.toEpochMillis(at))} (Philippine time)`;

export const rsvpDeadline = formatPhilippineTime(RSVP_LAST_OPEN_INSTANT);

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
  | { readonly _tag: "Invalid"; readonly values: RsvpFormValues; readonly errors: RsvpFormErrors };

export const readRsvpForm = (form: FormData, sheet: RsvpSheet): ReadForm => {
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
    if (guest.plusOne) plusOneNames.push({ guestId: guest.guestId, name });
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

export type SubmitOutcome =
  | { readonly _tag: "Saved" }
  | { readonly _tag: "NotFound" }
  | { readonly _tag: "DeadlinePassed" }
  | { readonly _tag: "GuestsMismatch" }
  | { readonly _tag: "Unavailable" };

const outcome = (_tag: SubmitOutcome["_tag"]) => Effect.succeed<SubmitOutcome>({ _tag });

const isPersonalLinkCode = Schema.is(PersonalLinkCode);

const awaitRsvpBookCaughtUp = (
  code: PersonalLinkCode,
  commits: ReadonlyArray<{ readonly stream: string; readonly version: number }>,
) =>
  Effect.gen(function* () {
    const api = yield* GuestApi.Client;
    yield* api.PersonalLinkRsvps({ code }, { atLeast: commits });
  }).pipe(Effect.ignore);

export const submitRsvp = (
  input: RsvpSubmission & {
    readonly invitationId: InvitationId;
    readonly code: string;
    readonly message: string;
  },
): Promise<SubmitOutcome> => {
  const { code } = input;
  if (!isPersonalLinkCode(code)) return Promise.resolve({ _tag: "NotFound" });
  return Effect.runPromise(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      const receipt = yield* api.SubmitRsvp({
        invitationId: input.invitationId,
        code,
        answers: input.answers,
        newPlusOnes: input.newPlusOnes,
        plusOneNames: input.plusOneNames,
        message: input.message.trim(),
      });
      yield* awaitRsvpBookCaughtUp(code, receipt.commits);
      return yield* outcome("Saved");
    }).pipe(
      Effect.catchTags({
        PersonalLinkNotFound: () => outcome("NotFound"),
        RsvpDeadlinePassed: () => outcome("DeadlinePassed"),
        RsvpGuestsMismatch: () => outcome("GuestsMismatch"),
      }),
      Effect.catchCause((cause) =>
        Effect.logError("Couldn't submit the RSVPs", cause).pipe(Effect.andThen(outcome("Unavailable"))),
      ),
      Effect.provide(GuestApiClient),
    ),
  );
};
