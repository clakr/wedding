import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import { PersonalLinkCancelled } from "./cancel-personal-link.command.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import { Invitation } from "./invitation.aggregate.ts";
import { InvitationDirectoryStore } from "./invitation-directory-store.ts";
import { PersonalLinkReissued } from "./reissue-personal-link.command.ts";

export class InvitationDirectory extends Domain.Projection(
  "InvitationDirectory",
  { from: [Invitation], key: Invitation, on: [InvitationCreated, PersonalLinkCancelled, PersonalLinkReissued] },
  {
    description:
      "Keeps one row per Invitation, with its current Personal link code, for the admin's list and for opening Personal links.",
  },
) {}

export const InvitationDirectoryLive = InvitationDirectory.toLayer(
  Effect.gen(function* () {
    const store = yield* InvitationDirectoryStore;
    return Effect.fnUntraced(function* (batch) {
      yield* Effect.forEach(
        batch,
        ({ key, event, envelope }) => {
          switch (event._tag) {
            case "InvitationCreated":
              return store.put([
                {
                  invitationId: key.id,
                  label: event.label,
                  guests: event.guests.map((guest) => guest.name),
                  link: { _tag: "Active", code: event.code },
                  createdAt: envelope.at,
                },
              ]);
            case "PersonalLinkCancelled":
              return store.setLink(key.id, { _tag: "Cancelled" });
            case "PersonalLinkReissued":
              return store.setLink(key.id, { _tag: "Active", code: event.code });
          }
        },
        { discard: true },
      ).pipe(Effect.orDie);
    });
  }),
);
