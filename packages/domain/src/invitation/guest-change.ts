import * as Schema from "effect/Schema";
import type { GuestAdded } from "./add-guest.command.ts";
import { Guest, GuestId, GuestName, guestNumber } from "./guest.ts";
import { InvitationId } from "./invitation.id.ts";
import type { GuestRemoved } from "./remove-guest.command.ts";
import type { GuestRenamed } from "./rename-guest.command.ts";
import type { PlusOneNamed, PlusOneRenamed } from "./submit-rsvp.command.ts";

/**
 * A change to an Invitation's Guests after it was created, for a store outside the model.
 * `seq` is the event's place in its Invitation's stream: a store keeps a Guest's newest name
 * by it, so a redelivered change is harmless.
 */
export const GuestChange = Schema.Union([
  Schema.TaggedStruct("Joined", { invitationId: InvitationId, seq: Schema.Int, guest: Guest, plusOne: Schema.Boolean }),
  Schema.TaggedStruct("Renamed", { invitationId: InvitationId, seq: Schema.Int, guestId: GuestId, name: GuestName }),
  Schema.TaggedStruct("Removed", { invitationId: InvitationId, seq: Schema.Int, guestId: GuestId }),
]);
export type GuestChange = typeof GuestChange.Type;

export interface GuestRow {
  readonly invitationId: InvitationId;
  readonly guest: Guest;
  readonly nameSeq: number;
  readonly plusOne: boolean;
  readonly removedSeq: number | null;
}

export const joinedAtCreation = (
  invitationId: InvitationId,
  seq: number,
  guests: ReadonlyArray<Guest>,
): ReadonlyArray<GuestChange> => guests.map((guest) => ({ _tag: "Joined", invitationId, seq, guest, plusOne: false }));

export const applyGuestChanges = (
  rows: ReadonlyMap<string, GuestRow>,
  changes: ReadonlyArray<GuestChange>,
): Map<string, GuestRow> => {
  const next = new Map(rows);
  for (const change of changes) {
    const guestId = change._tag === "Joined" ? change.guest.guestId : change.guestId;
    const key = `${change.invitationId} ${guestId}`;
    const row = next.get(key);
    switch (change._tag) {
      case "Joined":
        if (row === undefined) {
          next.set(key, {
            invitationId: change.invitationId,
            guest: change.guest,
            nameSeq: change.seq,
            plusOne: change.plusOne,
            removedSeq: null,
          });
        }
        break;
      case "Renamed":
        if (row !== undefined && row.nameSeq < change.seq) {
          next.set(key, { ...row, guest: { ...row.guest, name: change.name }, nameSeq: change.seq });
        }
        break;
      case "Removed":
        if (row !== undefined && row.removedSeq === null) next.set(key, { ...row, removedSeq: change.seq });
        break;
    }
  }
  return next;
};

export const guestRowsOf = (rows: ReadonlyMap<string, GuestRow>, invitationId: InvitationId) =>
  [...rows.values()]
    .filter((row) => row.invitationId === invitationId)
    .sort((a, b) => guestNumber(a.guest.guestId) - guestNumber(b.guest.guestId));

export type GuestChangeEvent = GuestAdded | PlusOneNamed | GuestRenamed | PlusOneRenamed | GuestRemoved;

export const guestChangeOf = (invitationId: InvitationId, seq: number, event: GuestChangeEvent): GuestChange => {
  switch (event._tag) {
    case "GuestAdded":
      return { _tag: "Joined", invitationId, seq, guest: event.guest, plusOne: false };
    case "PlusOneNamed":
      return { _tag: "Joined", invitationId, seq, guest: event.guest, plusOne: true };
    case "GuestRenamed":
    case "PlusOneRenamed":
      return { _tag: "Renamed", invitationId, seq, guestId: event.guestId, name: event.name };
    case "GuestRemoved":
      return { _tag: "Removed", invitationId, seq, guestId: event.guestId };
  }
};
