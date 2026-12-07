import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import { InvitationCreated } from "./create-invitation.command.ts";
import { Invitation } from "./invitation.aggregate.ts";
import { InvitationDirectoryStore } from "./invitation-directory-store.ts";

export class InvitationDirectory extends Domain.Projection(
  "InvitationDirectory",
  { from: [Invitation], key: Invitation, on: [InvitationCreated] },
  { description: "Keeps one row per Invitation for the admin's searchable list." },
) {}

export const InvitationDirectoryLive = InvitationDirectory.toLayer(
  Effect.gen(function* () {
    const store = yield* InvitationDirectoryStore;
    return Effect.fnUntraced(function* (batch) {
      yield* store
        .put(
          batch.map(({ key, event, envelope }) => ({
            invitationId: key.id,
            label: event.label,
            guests: event.guests.map((guest) => guest.name),
            code: event.code,
            createdAt: envelope.at,
          })),
        )
        .pipe(Effect.orDie);
    });
  }),
);
