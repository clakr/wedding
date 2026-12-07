import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";

export const Couple = Schema.Struct({ email: Schema.String });
export type Couple = typeof Couple.Type;

export class CurrentCouple extends Domain.RequestContext<CurrentCouple>()(
  "Wedding/CurrentCouple",
  Couple,
) {}
