import { Story } from "@alchemy.run/domain/Story";
import * as Layer from "effect/Layer";
import { CurrentCouple } from "../src/current-couple.context.ts";
import {
  CreateInvitation,
  InvitationCreated,
  PersonalLinkIssued,
} from "../src/invitation/create-invitation.command.ts";
import { GuestId } from "../src/invitation/guest.ts";
import { Invitation } from "../src/invitation/invitation.aggregate.ts";
import { InvitationId } from "../src/invitation/invitation.id.ts";
import {
  InvitationDirectoryStore,
  MemoryInvitationDirectoryStore,
} from "../src/invitation/invitation-directory-store.ts";
import { PersonalLink } from "../src/personal-link/personal-link.aggregate.ts";
import { PersonalLinkCode } from "../src/personal-link/personal-link-code.ts";
import { MemoryRsvpBookStore, RsvpBookStore } from "../src/rsvp/rsvp-book-store.ts";
import { Wedding, WeddingHandlers } from "../src/wedding.model.ts";

export const weddingStory = (
  stores: {
    readonly directory?: Layer.Layer<InvitationDirectoryStore>;
    readonly book?: Layer.Layer<RsvpBookStore>;
  } = {},
) =>
  Story.make(Wedding, {
    layer: WeddingHandlers.pipe(
      Layer.provide(
        Layer.mergeAll(stores.directory ?? MemoryInvitationDirectoryStore, stores.book ?? MemoryRsvpBookStore),
      ),
    ),
  });

export const story = weddingStory();

export const asCouple = Story.provide(CurrentCouple, { email: "couple@example.test" });

export const santos = Invitation.ref(InvitationId.make("inv-santos"));
export const santosCode = PersonalLinkCode.make("AAAAAAAAAAAAAAAAAAAAAA");
export const maria = GuestId.make("inv-santos.1");
export const jose = GuestId.make("inv-santos.2");

export const santosCreated = [
  asCouple,
  Story.clock("2027-01-10T04:00:00Z"),
  Story.when(
    new CreateInvitation({
      invitationId: santos.id,
      label: "The Santos family",
      guests: ["Maria Santos", "Jose Santos"],
      code: santosCode,
    }),
  ),
  Story.then(
    santos,
    new InvitationCreated({
      label: "The Santos family",
      guests: [
        { guestId: maria, name: "Maria Santos" },
        { guestId: jose, name: "Jose Santos" },
      ],
      code: santosCode,
    }),
  ),
  Story.then(PersonalLink.ref(santosCode), new PersonalLinkIssued({ invitationId: santos.id })),
] as const;
