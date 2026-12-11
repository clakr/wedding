import type { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import { Guest, GuestId, GuestName } from "../invitation/guest.ts";
import { InvitationId } from "../invitation/invitation.id.ts";
import { InvitationLabel } from "../invitation/invitation-label.ts";
import { DietaryNotes, MessageToTheCouple, RsvpAnswer } from "./rsvp-answer.ts";

export const RsvpBookEntry = Schema.Union([
  Schema.TaggedStruct("Invitation", {
    invitationId: InvitationId,
    seq: Schema.Int,
    label: InvitationLabel,
    guests: Schema.Array(Guest),
    createdAt: Schema.DateTimeUtc,
  }),
  Schema.TaggedStruct("Submission", {
    invitationId: InvitationId,
    seq: Schema.Int,
    submittedAt: Schema.DateTimeUtc,
    answers: Schema.Array(RsvpAnswer),
  }),
  Schema.TaggedStruct("Message", {
    invitationId: InvitationId,
    seq: Schema.Int,
    sentAt: Schema.DateTimeUtc,
    message: MessageToTheCouple,
  }),
]);
export type RsvpBookEntry = typeof RsvpBookEntry.Type;

export const RsvpSubmission = Schema.Struct({
  seq: Schema.Int,
  submittedAt: Schema.DateTimeUtc,
  answers: Schema.Array(RsvpAnswer),
});
export type RsvpSubmission = typeof RsvpSubmission.Type;

export const SentMessage = Schema.Struct({
  seq: Schema.Int,
  message: MessageToTheCouple,
  sentAt: Schema.DateTimeUtc,
});
export type SentMessage = typeof SentMessage.Type;

/** An Invitation's Guests, and every submission and message, oldest first. */
export const RsvpBookInvitation = Schema.Struct({
  invitationId: InvitationId,
  label: InvitationLabel,
  guests: Schema.Array(Guest),
  submissions: Schema.Array(RsvpSubmission),
  messages: Schema.Array(SentMessage),
});
export type RsvpBookInvitation = typeof RsvpBookInvitation.Type;

export const CurrentRsvp = Schema.Struct({
  attending: Schema.Boolean,
  dietaryNotes: DietaryNotes,
  submittedAt: Schema.DateTimeUtc,
});
export type CurrentRsvp = typeof CurrentRsvp.Type;

export const GuestRsvp = Schema.Struct({
  invitationId: InvitationId,
  label: InvitationLabel,
  guestId: GuestId,
  name: GuestName,
  rsvp: Schema.NullOr(CurrentRsvp),
});
export type GuestRsvp = typeof GuestRsvp.Type;

export const currentRsvps = (
  guests: ReadonlyArray<Guest>,
  submissions: ReadonlyArray<RsvpSubmission>,
): ReadonlyArray<CurrentRsvp | null> =>
  guests.map((guest) => {
    let current: CurrentRsvp | null = null;
    for (const { submittedAt, answers } of submissions) {
      const answer = answers.find((candidate) => candidate.guestId === guest.guestId);
      if (answer !== undefined) {
        current = { attending: answer.attending, dietaryNotes: answer.dietaryNotes, submittedAt };
      }
    }
    return current;
  });

export const guestRsvps = (
  invitations: ReadonlyArray<Pick<RsvpBookInvitation, "invitationId" | "label" | "guests" | "submissions">>,
): ReadonlyArray<GuestRsvp> =>
  invitations.flatMap(({ invitationId, label, guests, submissions }) => {
    const rsvps = currentRsvps(guests, submissions);
    return guests.map((guest, index) => ({
      invitationId,
      label,
      guestId: guest.guestId,
      name: guest.name,
      rsvp: rsvps[index] ?? null,
    }));
  });

export class RsvpBookUnavailable extends Schema.TaggedError<RsvpBookUnavailable>()(
  "RsvpBookUnavailable",
  {},
) {}

export class RsvpBookStore extends Context.Service<
  RsvpBookStore,
  {
    /** Write entries; one already written is left as it is. */
    readonly record: (
      entries: ReadonlyArray<RsvpBookEntry>,
    ) => Effect.Effect<void, RsvpBookUnavailable, RuntimeContext>;
    readonly invitation: (
      invitationId: InvitationId,
    ) => Effect.Effect<Option.Option<RsvpBookInvitation>, RsvpBookUnavailable, RuntimeContext>;
    /** Every Guest with their current RSVP: Invitations newest first, Guests in their Invitation's order. */
    readonly current: Effect.Effect<ReadonlyArray<GuestRsvp>, RsvpBookUnavailable, RuntimeContext>;
  }
>()("Wedding/RsvpBookStore") {}

type Keyed<Tag extends RsvpBookEntry["_tag"]> = ReadonlyMap<string, Extract<RsvpBookEntry, { _tag: Tag }>>;

interface Book {
  readonly invitations: Keyed<"Invitation">;
  readonly submissions: Keyed<"Submission">;
  readonly messages: Keyed<"Message">;
}

const bySeq = (a: { readonly seq: number }, b: { readonly seq: number }) => a.seq - b.seq;

const readInvitation = (book: Book, invitationId: InvitationId): Option.Option<RsvpBookInvitation> => {
  const invitation = book.invitations.get(invitationId);
  if (invitation === undefined) return Option.none();
  const thisInvitationsInOrder = <E extends { readonly invitationId: InvitationId; readonly seq: number }>(
    entries: Iterable<E>,
  ) => [...entries].filter((entry) => entry.invitationId === invitationId).sort(bySeq);
  return Option.some({
    invitationId,
    label: invitation.label,
    guests: invitation.guests,
    submissions: thisInvitationsInOrder(book.submissions.values()).map(({ seq, submittedAt, answers }) => ({
      seq,
      submittedAt,
      answers,
    })),
    messages: thisInvitationsInOrder(book.messages.values()).map(({ seq, message, sentAt }) => ({
      seq,
      message,
      sentAt,
    })),
  });
};

export const MemoryRsvpBookStore = Layer.effect(
  RsvpBookStore,
  Effect.gen(function* () {
    const book = yield* Ref.make<Book>({ invitations: new Map(), submissions: new Map(), messages: new Map() });
    return {
      record: (entries) =>
        Ref.update(book, (current) => {
          const invitations = new Map(current.invitations);
          const submissions = new Map(current.submissions);
          const messages = new Map(current.messages);
          for (const entry of entries) {
            const key = `${entry.invitationId}:${entry.seq}`;
            switch (entry._tag) {
              case "Invitation":
                if (!invitations.has(entry.invitationId)) invitations.set(entry.invitationId, entry);
                break;
              case "Submission":
                if (!submissions.has(key)) submissions.set(key, entry);
                break;
              case "Message":
                if (!messages.has(key)) messages.set(key, entry);
                break;
            }
          }
          return { invitations, submissions, messages };
        }),
      invitation: (invitationId) => Ref.get(book).pipe(Effect.map((current) => readInvitation(current, invitationId))),
      current: Ref.get(book).pipe(
        Effect.map((current) =>
          guestRsvps(
            [...current.invitations.values()]
              .sort(
                (a, b) =>
                  b.createdAt.epochMilliseconds - a.createdAt.epochMilliseconds ||
                  a.invitationId.localeCompare(b.invitationId),
              )
              .flatMap(({ invitationId }) => Option.toArray(readInvitation(current, invitationId))),
          ),
        ),
      ),
    };
  }),
);
