import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import type { InvitationId } from "./invitation.id.ts";

export const GuestId = Schema.String.pipe(Schema.brand("GuestId"));
export type GuestId = typeof GuestId.Type;

export const guestIdFor = (invitationId: InvitationId, number: number) => GuestId.make(`${invitationId}.${number}`);

export const guestNumber = (guestId: GuestId) => Number(guestId.slice(guestId.lastIndexOf(".") + 1));

export const GUEST_NAME_MAX_LENGTH = 80;

export const GuestName = Schema.Trimmed.check(
  Schema.isNonEmpty({ message: "Every Guest needs a name." }),
  Schema.isMaxLength(GUEST_NAME_MAX_LENGTH, { message: `Keep each name to ${GUEST_NAME_MAX_LENGTH} characters.` }),
);

export const INVITATION_CAPACITY = 20;

/** How many Guests an Invitation is created with. */
export const guestCount = [
  Schema.isMinLength(1, { message: "Add at least one Guest." }),
  Schema.isMaxLength(INVITATION_CAPACITY, { message: `An Invitation has at most ${INVITATION_CAPACITY} Guests.` }),
] as const;

/** The named Guests an Invitation is created with. */
export const InvitationGuests = Schema.Array(GuestName).check(...guestCount);

/** A Guest name as a client sends it: surrounding whitespace is trimmed before the rules apply. */
export const GuestNameInput = Schema.String.pipe(
  Schema.decodeTo(GuestName, SchemaTransformation.trim()),
);

/** Invitation Guests as a client sends them. */
export const InvitationGuestsInput = Schema.Array(GuestNameInput).check(...guestCount);

export const Guest = Schema.Struct({ guestId: GuestId, name: GuestName });
export type Guest = typeof Guest.Type;

export const InvitationGuest = Schema.Struct({
  guestId: GuestId,
  name: GuestName,
  plusOne: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
});
export type InvitationGuest = typeof InvitationGuest.Type;
