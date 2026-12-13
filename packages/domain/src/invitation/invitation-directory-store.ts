import type { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { Guest, GuestName } from "./guest.ts";
import {
  applyGuestChanges,
  type GuestChange,
  type GuestRow,
  guestRowsOf,
  joinedAtCreation,
} from "./guest-change.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationLabel } from "./invitation-label.ts";

export const DirectoryLink = Schema.Union([
  Schema.TaggedStruct("Active", { code: PersonalLinkCode }),
  Schema.TaggedStruct("Cancelled", {}),
]);
export type DirectoryLink = typeof DirectoryLink.Type;

export const InvitationRow = Schema.Struct({
  invitationId: InvitationId,
  label: InvitationLabel,
  guests: Schema.Array(GuestName),
  link: DirectoryLink,
  createdAt: Schema.DateTimeUtc,
});
export type InvitationRow = typeof InvitationRow.Type;

export const CreatedInvitationRow = Schema.Struct({
  invitationId: InvitationId,
  seq: Schema.Int,
  label: InvitationLabel,
  guests: Schema.Array(Guest),
  link: DirectoryLink,
  createdAt: Schema.DateTimeUtc,
});
export type CreatedInvitationRow = typeof CreatedInvitationRow.Type;

/** The Invitation directory could not be read or written. */
export class InvitationDirectoryUnavailable extends Schema.TaggedError<InvitationDirectoryUnavailable>()(
  "InvitationDirectoryUnavailable",
  {},
) {}

/** Where the admin's list of Invitations is kept, outside the model. */
export class InvitationDirectoryStore extends Context.Service<
  InvitationDirectoryStore,
  {
    /** Insert rows, or update an Invitation's row while keeping when it was created and its Guests' later changes. */
    readonly put: (
      rows: ReadonlyArray<CreatedInvitationRow>,
    ) => Effect.Effect<void, InvitationDirectoryUnavailable, RuntimeContext>;
    readonly setLink: (
      invitationId: InvitationId,
      link: DirectoryLink,
    ) => Effect.Effect<void, InvitationDirectoryUnavailable, RuntimeContext>;
    /** Apply changes to Guests; one already applied, or older than what is kept, changes nothing. */
    readonly changeGuests: (
      changes: ReadonlyArray<GuestChange>,
    ) => Effect.Effect<void, InvitationDirectoryUnavailable, RuntimeContext>;
    /** Every Invitation, newest first. */
    readonly list: Effect.Effect<
      ReadonlyArray<InvitationRow>,
      InvitationDirectoryUnavailable,
      RuntimeContext
    >;
    readonly findByCode: (
      code: PersonalLinkCode,
    ) => Effect.Effect<Option.Option<InvitationRow>, InvitationDirectoryUnavailable, RuntimeContext>;
  }
>()("Wedding/InvitationDirectoryStore") {}

type Listed = Omit<InvitationRow, "guests">;

interface Directory {
  readonly rows: ReadonlyMap<string, Listed>;
  readonly guests: ReadonlyMap<string, GuestRow>;
}

const withGuests = (directory: Directory, row: Listed): InvitationRow => ({
  ...row,
  guests: guestRowsOf(directory.guests, row.invitationId)
    .filter((guest) => guest.removedSeq === null)
    .map((guest) => guest.guest.name),
});

export const MemoryInvitationDirectoryStore = Layer.effect(
  InvitationDirectoryStore,
  Effect.gen(function* () {
    const directory = yield* Ref.make<Directory>({ rows: new Map(), guests: new Map() });
    return {
      put: (batch) =>
        Ref.update(directory, (current) => {
          const rows = new Map(current.rows);
          let guests = current.guests;
          for (const { seq, guests: created, ...row } of batch) {
            const createdAt = current.rows.get(row.invitationId)?.createdAt ?? row.createdAt;
            rows.set(row.invitationId, { ...row, createdAt });
            guests = applyGuestChanges(guests, joinedAtCreation(row.invitationId, seq, created));
          }
          return { rows, guests };
        }),
      setLink: (invitationId, link) =>
        Ref.update(directory, (current) => {
          const row = current.rows.get(invitationId);
          if (row === undefined) return current;
          return { ...current, rows: new Map(current.rows).set(invitationId, { ...row, link }) };
        }),
      changeGuests: (changes) =>
        Ref.update(directory, (current) => ({ ...current, guests: applyGuestChanges(current.guests, changes) })),
      list: Ref.get(directory).pipe(
        Effect.map((current) =>
          [...current.rows.values()]
            .sort((a, b) => b.createdAt.epochMilliseconds - a.createdAt.epochMilliseconds)
            .map((row) => withGuests(current, row)),
        ),
      ),
      findByCode: (code) =>
        Ref.get(directory).pipe(
          Effect.map((current) =>
            Option.fromNullishOr([...current.rows.values()].find((row) => row.link._tag === "Active" && row.link.code === code)).pipe(
              Option.map((row) => withGuests(current, row)),
            ),
          ),
        ),
    };
  }),
);
