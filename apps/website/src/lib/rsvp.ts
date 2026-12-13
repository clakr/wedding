import { GuestApi } from "@wedding/domain/guest-api.api";
import type { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import { isRsvpOpen, RSVP_LAST_OPEN_INSTANT, RSVP_TIME_ZONE } from "@wedding/domain/rsvp/rsvp-deadline";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { askGuestApiAboutCode, GuestApiClient } from "./personal-link.ts";
import type { RsvpSubmission } from "./rsvp-form.ts";

export const loadRsvpSheet = (code: string) =>
  askGuestApiAboutCode(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      return yield* api.PersonalLinkRsvps({ code });
    }),
  );

export const rsvpIsOpen = () => isRsvpOpen(DateTime.nowUnsafe());

const inPhilippineTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: RSVP_TIME_ZONE,
});

export const formatPhilippineTime = (at: DateTime.DateTime) =>
  `${inPhilippineTime.format(DateTime.toEpochMillis(at))} (Philippine time)`;

export const rsvpDeadline = formatPhilippineTime(RSVP_LAST_OPEN_INSTANT);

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
