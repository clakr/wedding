import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { GuestId, GuestName } from "../invitation/guest.ts";
import { InvitationId } from "../invitation/invitation.id.ts";
import { InvitationDirectory } from "../invitation/invitation-directory.projection.ts";
import {
  InvitationDirectoryStore,
  InvitationDirectoryUnavailable,
} from "../invitation/invitation-directory-store.ts";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../personal-link/personal-link-not-found.rejection.ts";
import { DietaryNotes } from "./rsvp-answer.ts";
import { RsvpBook } from "./rsvp-book.projection.ts";
import { currentRsvps, RsvpBookStore, RsvpBookUnavailable, SentMessage } from "./rsvp-book-store.ts";

const isPersonalLinkCode = Schema.is(PersonalLinkCode);

export class PersonalLinkRsvps extends Domain.Query(
  "PersonalLinkRsvps",
  {
    input: { code: Schema.String },
    success: Schema.Struct({
      invitationId: InvitationId,
      guests: Schema.Array(
        Schema.Struct({
          guestId: GuestId,
          name: GuestName,
          plusOne: Schema.Boolean,
          rsvp: Schema.NullOr(Schema.Struct({ attending: Schema.Boolean, dietaryNotes: DietaryNotes })),
        }),
      ),
      openPlusOneSlots: Schema.Int,
      messages: Schema.Array(SentMessage),
    }),
    waitsFor: [InvitationDirectory, RsvpBook],
    rejects: [PersonalLinkNotFound, InvitationDirectoryUnavailable, RsvpBookUnavailable],
  },
  {
    description:
      "The Invitation a Personal link code currently opens, with each Guest's current RSVP, whether they are a named plus-one, its open Plus-one slots, and the messages already sent to the couple, oldest first.",
  },
) {}

export const PersonalLinkRsvpsLive = PersonalLinkRsvps.toLayer(
  Effect.gen(function* () {
    const directory = yield* InvitationDirectoryStore;
    const book = yield* RsvpBookStore;
    return Effect.fnUntraced(function* ({ code }) {
      if (!isPersonalLinkCode(code)) return yield* new PersonalLinkNotFound();
      const row = yield* directory.findByCode(code);
      if (Option.isNone(row)) return yield* new PersonalLinkNotFound();
      const invitation = yield* book.invitation(row.value.invitationId);
      if (Option.isNone(invitation)) return yield* new RsvpBookUnavailable();
      const { invitationId, guests, openPlusOneSlots, submissions, messages } = invitation.value;
      const rsvps = currentRsvps(guests, submissions);
      return {
        invitationId,
        guests: guests.map((guest, index) => {
          const rsvp = rsvps[index] ?? null;
          return {
            guestId: guest.guestId,
            name: guest.name,
            plusOne: guest.plusOne,
            rsvp: rsvp === null ? null : { attending: rsvp.attending, dietaryNotes: rsvp.dietaryNotes },
          };
        }),
        openPlusOneSlots,
        messages,
      };
    });
  }),
);
