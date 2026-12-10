import type { D1Database } from "@cloudflare/workers-types";
import {
  InvitationDirectoryUnavailable,
  InvitationRow,
} from "@wedding/domain/invitation/invitation-directory-store";
import type { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

/** A row of the `invitation_directory` table, as D1 stores it. */
const Stored = InvitationRow.mapFields((fields) => ({
  ...fields,
  guests: Schema.fromJsonString(fields.guests),
  createdAt: Schema.DateTimeUtcFromString,
})).pipe(
  Schema.encodeKeys({ invitationId: "invitation_id", createdAt: "created_at" }),
);

const encodeStored = Schema.encodeSync(Stored);
const decodeStored = Schema.decodeUnknownEffect(Stored);

const upsert = `INSERT INTO invitation_directory (invitation_id, label, guests, code, created_at)
VALUES (?, ?, ?, ?, ?)
ON CONFLICT (invitation_id) DO UPDATE SET
  label = excluded.label,
  guests = excluded.guests,
  code = excluded.code`;

const selectAll = `SELECT invitation_id, label, guests, code, created_at
FROM invitation_directory
ORDER BY created_at DESC, invitation_id`;

const updateCode = `UPDATE invitation_directory SET code = ? WHERE invitation_id = ?`;

const selectByCode = `SELECT invitation_id, label, guests, code, created_at
FROM invitation_directory
WHERE code = ?`;

/** The Invitation directory kept in D1, given how to reach the database. */
export const makeD1InvitationDirectoryStore = <R>(database: Effect.Effect<D1Database, never, R>) => ({
  put: Effect.fnUntraced(function* (rows: ReadonlyArray<InvitationRow>) {
    if (rows.length === 0) return;
    const db = yield* database;
    const statements = rows.map((row) => {
      const stored = encodeStored(row);
      return db
        .prepare(upsert)
        .bind(stored.invitation_id, stored.label, stored.guests, stored.code, stored.created_at);
    });
    yield* Effect.tryPromise({
      try: () => db.batch(statements),
      catch: () => new InvitationDirectoryUnavailable(),
    });
  }),
  setCode: Effect.fnUntraced(function* (invitationId: InvitationId, code: PersonalLinkCode | null) {
    const db = yield* database;
    yield* Effect.tryPromise({
      try: () => db.prepare(updateCode).bind(code, invitationId).run(),
      catch: () => new InvitationDirectoryUnavailable(),
    });
  }),
  findByCode: Effect.fnUntraced(function* (code: PersonalLinkCode) {
    const db = yield* database;
    const result = yield* Effect.tryPromise({
      try: () => db.prepare(selectByCode).bind(code).first(),
      catch: () => new InvitationDirectoryUnavailable(),
    });
    if (result === null) return Option.none();
    return Option.some(
      yield* decodeStored(result).pipe(Effect.mapError(() => new InvitationDirectoryUnavailable())),
    );
  }),
  list: Effect.gen(function* () {
    const db = yield* database;
    const { results } = yield* Effect.tryPromise({
      try: () => db.prepare(selectAll).all(),
      catch: () => new InvitationDirectoryUnavailable(),
    });
    return yield* Effect.forEach(results, (result) =>
      decodeStored(result).pipe(Effect.mapError(() => new InvitationDirectoryUnavailable())),
    );
  }),
});
