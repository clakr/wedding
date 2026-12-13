import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CoupleAccess } from "../couple.middleware.ts";
import { Headcounts, headcounts } from "./headcounts.ts";
import { RsvpBook } from "./rsvp-book.projection.ts";
import { GuestRsvp, RsvpBookStore, RsvpBookUnavailable } from "./rsvp-book-store.ts";

export class Rsvps extends Domain.Query(
  "Rsvps",
  {
    success: Schema.Struct({
      guests: Schema.Array(GuestRsvp),
      headcounts: Headcounts,
      openPlusOneSlots: Schema.Int,
    }),
    waitsFor: [RsvpBook],
    middleware: [CoupleAccess],
    rejects: [RsvpBookUnavailable],
  },
  {
    description:
      "Every Guest's current RSVP and dietary notes, Invitations newest first, with headcounts of Guests (attending, declined and no RSVP yet) and the open Plus-one slots, which no headcount includes.",
  },
) {}

export const RsvpsLive = Rsvps.toLayer(
  Effect.gen(function* () {
    const book = yield* RsvpBookStore;
    return () =>
      book.current.pipe(
        Effect.map(({ guests, openPlusOneSlots }) => ({
          guests,
          headcounts: headcounts(guests.map((guest) => guest.rsvp)),
          openPlusOneSlots,
        })),
      );
  }),
);
