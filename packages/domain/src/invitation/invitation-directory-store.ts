import type { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { GuestName } from "./guest.ts";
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

/** The Invitation directory could not be read or written. */
export class InvitationDirectoryUnavailable extends Schema.TaggedError<InvitationDirectoryUnavailable>()(
  "InvitationDirectoryUnavailable",
  {},
) {}

/** Where the admin's list of Invitations is kept, outside the model. */
export class InvitationDirectoryStore extends Context.Service<
  InvitationDirectoryStore,
  {
    /** Insert rows, or update an Invitation's row while keeping when it was created. */
    readonly put: (
      rows: ReadonlyArray<InvitationRow>,
    ) => Effect.Effect<void, InvitationDirectoryUnavailable, RuntimeContext>;
    readonly setLink: (
      invitationId: InvitationId,
      link: DirectoryLink,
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

export const MemoryInvitationDirectoryStore = Layer.effect(
  InvitationDirectoryStore,
  Effect.gen(function* () {
    const rows = yield* Ref.make(new Map<string, InvitationRow>());
    return {
      put: (batch) =>
        Ref.update(rows, (current) => {
          const next = new Map(current);
          for (const row of batch) {
            const createdAt = current.get(row.invitationId)?.createdAt ?? row.createdAt;
            next.set(row.invitationId, { ...row, createdAt });
          }
          return next;
        }),
      setLink: (invitationId, link) =>
        Ref.update(rows, (current) => {
          const row = current.get(invitationId);
          if (row === undefined) return current;
          return new Map(current).set(invitationId, { ...row, link });
        }),
      list: Ref.get(rows).pipe(
        Effect.map((current) =>
          [...current.values()].sort(
            (a, b) => b.createdAt.epochMilliseconds - a.createdAt.epochMilliseconds,
          ),
        ),
      ),
      findByCode: (code) =>
        Ref.get(rows).pipe(
          Effect.map((current) => Option.fromNullishOr([...current.values()].find((row) => row.link._tag === "Active" && row.link.code === code))),
        ),
    };
  }),
);
