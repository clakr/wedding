import { GuestApi } from "@wedding/domain/guest-api.api";
import type { GuestId } from "@wedding/domain/invitation/guest";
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

export interface RsvpFormValues {
  readonly answers: ReadonlyMap<
    GuestId,
    { readonly attending: Attending | undefined; readonly dietaryNotes: string }
  >;
  readonly message: string;
}

export interface RsvpFormErrors {
  readonly guests: ReadonlyMap<GuestId, string>;
  readonly message?: string;
  readonly form?: string;
}

export const noErrors: RsvpFormErrors = { guests: new Map() };

export const formError = (form: string): RsvpFormErrors => ({ guests: new Map(), form });

export const attendingField = (guestId: GuestId) => `attending:${guestId}`;
export const dietaryNotesField = (guestId: GuestId) => `dietary-notes:${guestId}`;
export const MESSAGE_FIELD = "message";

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
  message: "",
});

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export type ReadForm =
  | { readonly _tag: "Valid"; readonly values: RsvpFormValues; readonly answers: ReadonlyArray<RsvpAnswer> }
  | { readonly _tag: "Invalid"; readonly values: RsvpFormValues; readonly errors: RsvpFormErrors };

export const readRsvpForm = (form: FormData, sheet: RsvpSheet): ReadForm => {
  const values: RsvpFormValues = {
    answers: new Map(
      sheet.guests.map((guest) => {
        const attending = text(form, attendingField(guest.guestId));
        return [
          guest.guestId,
          {
            attending: attending === "yes" || attending === "no" ? attending : undefined,
            dietaryNotes: attending === "no" ? "" : text(form, dietaryNotesField(guest.guestId)),
          },
        ];
      }),
    ),
    message: text(form, MESSAGE_FIELD),
  };
  const guests = new Map<GuestId, string>();
  const answers = sheet.guests.flatMap((guest): Array<RsvpAnswer> => {
    const answer = values.answers.get(guest.guestId);
    if (answer?.attending === undefined) {
      guests.set(guest.guestId, `Let us know whether ${guest.name} can come.`);
      return [];
    }
    const dietaryNotes = answer.dietaryNotes.trim();
    if (dietaryNotes.length > DIETARY_NOTES_MAX_LENGTH) {
      guests.set(guest.guestId, `Keep dietary notes to ${DIETARY_NOTES_MAX_LENGTH} characters.`);
      return [];
    }
    return [{ guestId: guest.guestId, attending: answer.attending === "yes", dietaryNotes }];
  });
  const message =
    values.message.trim().length > MESSAGE_TO_THE_COUPLE_MAX_LENGTH
      ? `Keep the message to ${MESSAGE_TO_THE_COUPLE_MAX_LENGTH} characters.`
      : undefined;
  if (guests.size > 0 || message !== undefined) {
    return { _tag: "Invalid", values, errors: { guests, ...(message === undefined ? {} : { message }) } };
  }
  return { _tag: "Valid", values, answers };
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

export const submitRsvp = (input: {
  readonly invitationId: InvitationId;
  readonly code: string;
  readonly answers: ReadonlyArray<RsvpAnswer>;
  readonly message: string;
}): Promise<SubmitOutcome> => {
  const { code } = input;
  if (!isPersonalLinkCode(code)) return Promise.resolve({ _tag: "NotFound" });
  return Effect.runPromise(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      const receipt = yield* api.SubmitRsvp({
        invitationId: input.invitationId,
        code,
        answers: input.answers,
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
