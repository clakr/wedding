import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { GuestId, GuestName } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { InvitationLabel } from "@wedding/domain/invitation/invitation-label";
import { DietaryNotes, MessageToTheCouple } from "@wedding/domain/rsvp/rsvp-answer";
import {
  guestRsvps,
  type RsvpBookEntry,
  type RsvpBookInvitation,
  RsvpBookUnavailable,
  type RsvpSubmission,
  type SentMessage,
} from "@wedding/domain/rsvp/rsvp-book-store";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const InvitationColumns = Schema.Struct({ invitation_id: InvitationId, label: InvitationLabel });

const GuestColumns = Schema.Struct({ invitation_id: InvitationId, guest_id: GuestId, name: GuestName });

const AnswerColumns = Schema.Struct({
  invitation_id: InvitationId,
  seq: Schema.Int,
  guest_id: GuestId,
  attending: Schema.BooleanFromBit,
  dietary_notes: DietaryNotes,
  submitted_at: Schema.DateTimeUtcFromString,
});

const MessageColumns = Schema.Struct({
  invitation_id: InvitationId,
  seq: Schema.Int,
  message: MessageToTheCouple,
  sent_at: Schema.DateTimeUtcFromString,
});

const unavailable = () => new RsvpBookUnavailable();

const decodeAll = <S extends Schema.Top & { readonly DecodingServices: never }>(
  schema: S,
  rows: ReadonlyArray<unknown> | undefined,
) => Schema.decodeUnknownEffect(Schema.Array(schema))(rows ?? []).pipe(Effect.mapError(unavailable));

const insertInvitation = `INSERT OR IGNORE INTO rsvp_invitation (invitation_id, label, created_at) VALUES (?, ?, ?)`;
const insertGuest = `INSERT OR IGNORE INTO rsvp_guest (invitation_id, position, guest_id, name) VALUES (?, ?, ?, ?)`;
const insertAnswer = `INSERT OR IGNORE INTO rsvp_answer
  (invitation_id, seq, guest_id, attending, dietary_notes, submitted_at)
VALUES (?, ?, ?, ?, ?, ?)`;
const insertMessage = `INSERT OR IGNORE INTO rsvp_message (invitation_id, seq, message, sent_at) VALUES (?, ?, ?, ?)`;

const selects = (invitationId?: InvitationId) => {
  const where = (column: string) => (invitationId === undefined ? "" : `WHERE ${column} = ?`);
  return {
    invitations: `SELECT invitation_id, label FROM rsvp_invitation ${where("invitation_id")}
ORDER BY created_at DESC, invitation_id`,
    guests: `SELECT invitation_id, guest_id, name FROM rsvp_guest ${where("invitation_id")}
ORDER BY invitation_id, position`,
    answers: `SELECT a.invitation_id, a.seq, a.guest_id, a.attending, a.dietary_notes, a.submitted_at
FROM rsvp_answer a
LEFT JOIN rsvp_guest g ON g.invitation_id = a.invitation_id AND g.guest_id = a.guest_id
${where("a.invitation_id")}
ORDER BY a.invitation_id, a.seq, g.position`,
    messages: `SELECT invitation_id, seq, message, sent_at FROM rsvp_message ${where("invitation_id")}
ORDER BY invitation_id, seq`,
  };
};

const statementsFor = (db: D1Database, entry: RsvpBookEntry): ReadonlyArray<D1PreparedStatement> => {
  switch (entry._tag) {
    case "Invitation":
      return [
        db.prepare(insertInvitation).bind(entry.invitationId, entry.label, DateTime.formatIso(entry.createdAt)),
        ...entry.guests.map((guest, position) =>
          db.prepare(insertGuest).bind(entry.invitationId, position, guest.guestId, guest.name),
        ),
      ];
    case "Submission":
      return entry.answers.map((answer) =>
        db
          .prepare(insertAnswer)
          .bind(
            entry.invitationId,
            entry.seq,
            answer.guestId,
            answer.attending ? 1 : 0,
            answer.dietaryNotes,
            DateTime.formatIso(entry.submittedAt),
          ),
      );
    case "Message":
      return [
        db.prepare(insertMessage).bind(entry.invitationId, entry.seq, entry.message, DateTime.formatIso(entry.sentAt)),
      ];
  }
};

const groupBy = <A>(rows: ReadonlyArray<A>, key: (row: A) => string) => {
  const groups = new Map<string, Array<A>>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group === undefined) groups.set(key(row), [row]);
    else group.push(row);
  }
  return groups;
};

export const toSubmissions = (answers: ReadonlyArray<typeof AnswerColumns.Type>): ReadonlyArray<RsvpSubmission> =>
  [...groupBy(answers, (row) => String(row.seq)).values()]
    .flatMap((rows) => {
      const [first] = rows;
      if (first === undefined) return [];
      return [
        {
          seq: first.seq,
          submittedAt: first.submitted_at,
          answers: rows.map((row) => ({ guestId: row.guest_id, attending: row.attending, dietaryNotes: row.dietary_notes })),
        },
      ];
    })
    .sort((a, b) => a.seq - b.seq);

const toInvitations = (rows: {
  readonly invitations: ReadonlyArray<typeof InvitationColumns.Type>;
  readonly guests: ReadonlyArray<typeof GuestColumns.Type>;
  readonly answers: ReadonlyArray<typeof AnswerColumns.Type>;
  readonly messages: ReadonlyArray<typeof MessageColumns.Type>;
}): ReadonlyArray<RsvpBookInvitation> => {
  const guests = groupBy(rows.guests, (row) => row.invitation_id);
  const answers = groupBy(rows.answers, (row) => row.invitation_id);
  const messages = groupBy(rows.messages, (row) => row.invitation_id);
  return rows.invitations.map(({ invitation_id: invitationId, label }) => ({
    invitationId,
    label,
    guests: (guests.get(invitationId) ?? []).map((row) => ({ guestId: row.guest_id, name: row.name })),
    submissions: toSubmissions(answers.get(invitationId) ?? []),
    messages: (messages.get(invitationId) ?? []).map(
      (row): SentMessage => ({ seq: row.seq, message: row.message, sentAt: row.sent_at }),
    ),
  }));
};

export const makeD1RsvpBookStore = <R>(database: Effect.Effect<D1Database, never, R>) => {
  const read = Effect.fnUntraced(function* (options: { invitationId?: InvitationId; withMessages: boolean }) {
    const db = yield* database;
    const sql = selects(options.invitationId);
    const bind = (query: string) =>
      options.invitationId === undefined ? db.prepare(query) : db.prepare(query).bind(options.invitationId);
    const [invitations, guests, answers, messages] = yield* Effect.tryPromise({
      try: () =>
        db.batch([sql.invitations, sql.guests, sql.answers, ...(options.withMessages ? [sql.messages] : [])].map(bind)),
      catch: unavailable,
    });
    return toInvitations({
      invitations: yield* decodeAll(InvitationColumns, invitations?.results),
      guests: yield* decodeAll(GuestColumns, guests?.results),
      answers: yield* decodeAll(AnswerColumns, answers?.results),
      messages: yield* decodeAll(MessageColumns, messages?.results),
    });
  });

  return {
    record: Effect.fnUntraced(function* (entries: ReadonlyArray<RsvpBookEntry>) {
      if (entries.length === 0) return;
      const db = yield* database;
      yield* Effect.tryPromise({
        try: () => db.batch(entries.flatMap((entry) => statementsFor(db, entry))),
        catch: unavailable,
      });
    }),
    invitation: (invitationId: InvitationId) =>
      read({ invitationId, withMessages: true }).pipe(Effect.map((found) => Option.fromNullishOr(found[0]))),
    current: read({ withMessages: false }).pipe(Effect.map(guestRsvps)),
  };
};
