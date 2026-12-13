import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { GuestName, guestNumber } from "@wedding/domain/invitation/guest";
import { type GuestChange, joinedAtCreation } from "@wedding/domain/invitation/guest-change";
import {
  type CreatedInvitationRow,
  type DirectoryLink,
  InvitationDirectoryUnavailable,
  InvitationRow,
} from "@wedding/domain/invitation/invitation-directory-store";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const Stored = InvitationRow.mapFields(({ link: _link, guests: _guests, ...fields }) => ({
  ...fields,
  code: Schema.NullOr(PersonalLinkCode),
  createdAt: Schema.DateTimeUtcFromString,
})).pipe(Schema.encodeKeys({ invitationId: "invitation_id", createdAt: "created_at" }));

const GuestColumns = Schema.Struct({ invitation_id: InvitationId, name: GuestName });

const encodeColumns = Schema.encodeSync(Stored);
const decodeColumns = Schema.decodeUnknownEffect(Stored);
const encodeCreationNames = Schema.encodeSync(Schema.fromJsonString(Schema.Array(GuestName)));
const decodeGuests = Schema.decodeUnknownEffect(Schema.Array(GuestColumns));

const unavailable = () => new InvitationDirectoryUnavailable();

const toLink = (code: PersonalLinkCode | null): DirectoryLink =>
  code === null ? { _tag: "Cancelled" } : { _tag: "Active", code };

const toCode = (link: DirectoryLink): PersonalLinkCode | null => (link._tag === "Active" ? link.code : null);

const upsert = `INSERT INTO invitation_directory (invitation_id, label, guests, code, created_at)
VALUES (?, ?, ?, ?, ?)
ON CONFLICT (invitation_id) DO UPDATE SET
  label = excluded.label,
  code = excluded.code`;

const insertGuest = `INSERT INTO invitation_directory_guest (invitation_id, guest_id, position, name, name_seq)
VALUES (?, ?, ?, ?, ?)
ON CONFLICT (invitation_id, guest_id) DO NOTHING`;

const renameGuest = `UPDATE invitation_directory_guest SET name = ?, name_seq = ?
WHERE invitation_id = ? AND guest_id = ? AND name_seq < ?`;

const removeGuest = `UPDATE invitation_directory_guest SET removed_seq = ?
WHERE invitation_id = ? AND guest_id = ? AND removed_seq IS NULL`;

const selectAll = `SELECT invitation_id, label, code, created_at
FROM invitation_directory
ORDER BY created_at DESC, invitation_id`;

const selectCurrentGuests = `SELECT invitation_id, name FROM invitation_directory_guest
WHERE removed_seq IS NULL
ORDER BY invitation_id, position`;

const updateCode = `UPDATE invitation_directory SET code = ? WHERE invitation_id = ?`;

const selectByCode = `SELECT invitation_id, label, code, created_at
FROM invitation_directory
WHERE code = ?`;

const selectCurrentGuestsByCode = `SELECT g.invitation_id, g.name
FROM invitation_directory_guest g
JOIN invitation_directory d ON d.invitation_id = g.invitation_id
WHERE d.code = ? AND g.removed_seq IS NULL
ORDER BY g.position`;

const guestStatement = (db: D1Database, change: GuestChange): D1PreparedStatement => {
  switch (change._tag) {
    case "Joined":
      return db
        .prepare(insertGuest)
        .bind(
          change.invitationId,
          change.guest.guestId,
          guestNumber(change.guest.guestId) - 1,
          change.guest.name,
          change.seq,
        );
    case "Renamed":
      return db.prepare(renameGuest).bind(change.name, change.seq, change.invitationId, change.guestId, change.seq);
    case "Removed":
      return db.prepare(removeGuest).bind(change.seq, change.invitationId, change.guestId);
  }
};

const withGuests = (rows: ReadonlyArray<unknown>, guests: ReadonlyArray<typeof GuestColumns.Type>) =>
  Effect.forEach(rows, (row) =>
    decodeColumns(row).pipe(
      Effect.map(({ code, ...fields }) => ({
        ...fields,
        guests: guests.filter((guest) => guest.invitation_id === fields.invitationId).map((guest) => guest.name),
        link: toLink(code),
      })),
    ),
  ).pipe(Effect.mapError(unavailable));

/** The Invitation directory kept in D1, given how to reach the database. */
export const makeD1InvitationDirectoryStore = <R>(database: Effect.Effect<D1Database, never, R>) => ({
  put: Effect.fnUntraced(function* (rows: ReadonlyArray<CreatedInvitationRow>) {
    if (rows.length === 0) return;
    const db = yield* database;
    const statements = rows.flatMap(({ seq, guests, link, ...row }) => {
      const stored = encodeColumns({ ...row, code: toCode(link) });
      return [
        db
          .prepare(upsert)
          .bind(
            stored.invitation_id,
            stored.label,
            encodeCreationNames(guests.map((guest) => guest.name)),
            stored.code,
            stored.created_at,
          ),
        ...joinedAtCreation(row.invitationId, seq, guests).map((change) => guestStatement(db, change)),
      ];
    });
    yield* Effect.tryPromise({ try: () => db.batch(statements), catch: unavailable });
  }),
  setLink: Effect.fnUntraced(function* (invitationId: InvitationId, link: DirectoryLink) {
    const db = yield* database;
    yield* Effect.tryPromise({
      try: () => db.prepare(updateCode).bind(toCode(link), invitationId).run(),
      catch: unavailable,
    });
  }),
  changeGuests: Effect.fnUntraced(function* (changes: ReadonlyArray<GuestChange>) {
    if (changes.length === 0) return;
    const db = yield* database;
    yield* Effect.tryPromise({
      try: () => db.batch(changes.map((change) => guestStatement(db, change))),
      catch: unavailable,
    });
  }),
  findByCode: Effect.fnUntraced(function* (code: PersonalLinkCode) {
    const db = yield* database;
    const [rows, guests] = yield* Effect.tryPromise({
      try: () => db.batch([db.prepare(selectByCode).bind(code), db.prepare(selectCurrentGuestsByCode).bind(code)]),
      catch: unavailable,
    });
    const decodedGuests = yield* decodeGuests(guests?.results ?? []).pipe(Effect.mapError(unavailable));
    const found = yield* withGuests(rows?.results ?? [], decodedGuests);
    return Option.fromNullishOr(found[0]);
  }),
  list: Effect.gen(function* () {
    const db = yield* database;
    const [rows, guests] = yield* Effect.tryPromise({
      try: () => db.batch([db.prepare(selectAll), db.prepare(selectCurrentGuests)]),
      catch: unavailable,
    });
    const decodedGuests = yield* decodeGuests(guests?.results ?? []).pipe(Effect.mapError(unavailable));
    return yield* withGuests(rows?.results ?? [], decodedGuests);
  }),
});
