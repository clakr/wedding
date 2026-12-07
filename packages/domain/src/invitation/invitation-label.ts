import * as Schema from "effect/Schema";

/** What the couple calls an Invitation in admin. Guests never see it. */
export const InvitationLabel = Schema.Trimmed.check(
  Schema.isNonEmpty({ message: "Give the Invitation a label." }),
  Schema.isMaxLength(100, { message: "Keep the label to 100 characters." }),
);
