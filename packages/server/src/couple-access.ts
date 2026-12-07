import { COUPLE_EMAIL_HEADER, CoupleAccess, Unauthorized } from "@wedding/domain/couple.middleware";
import { CurrentCouple } from "@wedding/domain/current-couple.context";
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";

/** Trusts the admin Worker, the server's only caller, which has already checked Access. */
export const CoupleAccessLive = Layer.succeed(CoupleAccess, (effect, { headers }) =>
  Option.match(Headers.get(headers, COUPLE_EMAIL_HEADER), {
    onNone: () => Effect.fail(new Unauthorized()),
    onSome: (email) => Effect.provideService(effect, CurrentCouple, { email }),
  }),
);
