import * as Domain from "@alchemy.run/domain";
import * as Layer from "effect/Layer";
import { Invitation } from "./invitation/invitation.aggregate.ts";
import { InvitationCreation } from "./invitation/invitation-creation.decision.ts";
import { InvitationDirectory, InvitationDirectoryLive } from "./invitation/invitation-directory.projection.ts";
import { Invitations, InvitationsLive } from "./invitation/invitations.query.ts";
import { PersonalLink } from "./personal-link/personal-link.aggregate.ts";

export class Wedding extends Domain.Model("Wedding", {
  aggregates: [Invitation, PersonalLink],
  decisions: [InvitationCreation],
  projections: [InvitationDirectory],
  queries: [Invitations],
}) {}

/** Every projection and query implementation, as one Layer. */
export const WeddingHandlers = Layer.mergeAll(InvitationDirectoryLive, InvitationsLive);
