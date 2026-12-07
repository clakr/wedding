import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";

export const GuestId = Schema.String.pipe(Schema.brand("GuestId"));
export type GuestId = typeof GuestId.Type;

export const GuestName = Schema.Trimmed.check(
  Schema.isNonEmpty({ message: "Every Guest needs a name." }),
  Schema.isMaxLength(80, { message: "Keep each name to 80 characters." }),
);

/** How many Guests an Invitation is created with. */
export const guestCount = [
  Schema.isMinLength(1, { message: "Add at least one Guest." }),
  Schema.isMaxLength(20, { message: "An Invitation has at most 20 Guests." }),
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
