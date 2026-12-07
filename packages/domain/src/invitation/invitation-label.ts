import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";

/** What the couple calls an Invitation in admin. Guests never see it. */
export const InvitationLabel = Schema.Trimmed.check(
  Schema.isNonEmpty({ message: "Give the Invitation a label." }),
  Schema.isMaxLength(100, { message: "Keep the label to 100 characters." }),
);

/** A label as a client sends it: surrounding whitespace is trimmed before the rules apply. */
export const InvitationLabelInput = Schema.String.pipe(
  Schema.decodeTo(InvitationLabel, SchemaTransformation.trim()),
);
