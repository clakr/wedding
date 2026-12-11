import {
  COUPLE_EMAIL_HEADER,
  CoupleAccess,
  SERVER_KEY_ENV,
  SERVER_KEY_HEADER,
  Unauthorized,
} from "@wedding/domain/couple.middleware";
import { CurrentCouple, type Couple } from "@wedding/domain/current-couple.context";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";

export class ServerKey extends Context.Service<
  ServerKey,
  { readonly get: Effect.Effect<Redacted.Redacted<string>> }
>()("Wedding/ServerKey") {
  /**
   * Read per request: during a plan, Alchemy binds any `Config` read at init from the
   * stack's own secrets, but this key comes from the `Random` resource on the Worker's env.
   */
  static readonly fromEnv = Layer.succeed(ServerKey, {
    get: Effect.orDie(Config.Redacted(SERVER_KEY_ENV)),
  });
}

const encoder = new TextEncoder();

const digest = (text: string) =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", encoder.encode(text))).pipe(
    Effect.map((hash) => new Uint8Array(hash)),
  );

const constantTimeKeyMatch = (given: string, expected: Redacted.Redacted<string>) =>
  Effect.all([digest(given), digest(Redacted.value(expected))]).pipe(
    Effect.map(([a, b]) => a.reduce((diff, byte, i) => diff | (byte ^ (b[i] ?? 0)), 0) === 0),
  );

export const carriesServerKey = (
  serverKey: ServerKey["Service"],
  headers: Headers.Headers,
): Effect.Effect<boolean> =>
  Effect.gen(function* () {
    const given = Headers.get(headers, SERVER_KEY_HEADER);
    if (Option.isNone(given)) return false;
    const expected = yield* serverKey.get;
    if (Redacted.value(expected) === "") return false;
    return yield* constantTimeKeyMatch(given.value, expected);
  });

export const authorizeCouple = (
  serverKey: ServerKey["Service"],
  headers: Headers.Headers,
): Effect.Effect<Couple, Unauthorized> =>
  Effect.gen(function* () {
    const email = Headers.get(headers, COUPLE_EMAIL_HEADER);
    if (Option.isNone(email)) return yield* new Unauthorized();
    if (!(yield* carriesServerKey(serverKey, headers))) return yield* new Unauthorized();
    return { email: email.value };
  });

export const CoupleAccessLive = Layer.effect(
  CoupleAccess,
  Effect.gen(function* () {
    const serverKey = yield* ServerKey;
    return (effect, { headers }) =>
      authorizeCouple(serverKey, headers).pipe(
        Effect.flatMap((couple) => Effect.provideService(effect, CurrentCouple, couple)),
      );
  }),
);
