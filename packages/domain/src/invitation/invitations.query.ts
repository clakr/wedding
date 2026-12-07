import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { InvitationDirectory } from "./invitation-directory.projection.ts";
import {
  InvitationDirectoryStore,
  InvitationDirectoryUnavailable,
  InvitationRow,
} from "./invitation-directory-store.ts";

export class Invitations extends Domain.Query(
  "Invitations",
  {
    success: Schema.Array(InvitationRow),
    waitsFor: [InvitationDirectory],
    middleware: [CoupleAccess],
    rejects: [InvitationDirectoryUnavailable],
  },
  { description: "Every Invitation with its Guests and current Personal link code, newest first." },
) {}

export const InvitationsLive = Invitations.toLayer(
  Effect.gen(function* () {
    const store = yield* InvitationDirectoryStore;
    return () => store.list;
  }),
);
