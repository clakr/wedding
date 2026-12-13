import * as Domain from "@alchemy.run/domain";
import * as Layer from "effect/Layer";
import { Invitation } from "./invitation/invitation.aggregate.ts";
import { InvitationDetails, InvitationDetailsLive } from "./invitation/invitation-details.query.ts";
import { InvitationCreation } from "./invitation/invitation-creation.decision.ts";
import { InvitationDirectory, InvitationDirectoryLive } from "./invitation/invitation-directory.projection.ts";
import { Invitations, InvitationsLive } from "./invitation/invitations.query.ts";
import { PersonalLinkReissue } from "./invitation/personal-link-reissue.decision.ts";
import { PersonalLink } from "./personal-link/personal-link.aggregate.ts";
import {
  PersonalLinkInvitation,
  PersonalLinkInvitationLive,
} from "./personal-link/personal-link-invitation.query.ts";
import { PersonalLinkRsvps, PersonalLinkRsvpsLive } from "./rsvp/personal-link-rsvps.query.ts";
import { RsvpBook, RsvpBookLive } from "./rsvp/rsvp-book.projection.ts";
import { RsvpHistory, RsvpHistoryLive } from "./rsvp/rsvp-history.query.ts";
import { Rsvps, RsvpsLive } from "./rsvp/rsvps.query.ts";

export class Wedding extends Domain.Model("Wedding", {
  aggregates: [Invitation, PersonalLink],
  decisions: [InvitationCreation, PersonalLinkReissue],
  projections: [InvitationDirectory, RsvpBook],
  queries: [Invitations, InvitationDetails, PersonalLinkInvitation, PersonalLinkRsvps, Rsvps, RsvpHistory],
}) {}

/** Every projection and query implementation, as one Layer. */
export const WeddingHandlers = Layer.mergeAll(
  InvitationDirectoryLive,
  InvitationsLive,
  InvitationDetailsLive,
  PersonalLinkInvitationLive,
  RsvpBookLive,
  PersonalLinkRsvpsLive,
  RsvpsLive,
  RsvpHistoryLive,
);
