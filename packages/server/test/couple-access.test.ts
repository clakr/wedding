import { expect, it } from "@effect/vitest";
import { COUPLE_EMAIL_HEADER, SERVER_KEY_HEADER } from "@wedding/domain/couple.middleware";
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as Redacted from "effect/Redacted";
import { authorizeCouple, carriesServerKey } from "../src/couple-access.ts";

const KEY = "3f9c".repeat(16);
const serverKey = { get: Effect.succeed(Redacted.make(KEY)) };

const authorize = (headers: Record<string, string>) => authorizeCouple(serverKey, Headers.fromInput(headers));

it.effect("lets the admin through with the couple's email when the key matches", () =>
  Effect.gen(function* () {
    const couple = yield* authorize({ [SERVER_KEY_HEADER]: KEY, [COUPLE_EMAIL_HEADER]: "couple@example.com" });

    expect(couple).toEqual({ email: "couple@example.com" });
  }),
);

it.effect("rejects a couple email sent without the key", () =>
  Effect.gen(function* () {
    const error = yield* Effect.flip(authorize({ [COUPLE_EMAIL_HEADER]: "couple@example.com" }));

    expect(error._tag).toBe("Unauthorized");
  }),
);

it.effect("rejects a couple email sent with the wrong key", () =>
  Effect.gen(function* () {
    const wrong = "4f9c".repeat(16);
    const error = yield* Effect.flip(
      authorize({ [SERVER_KEY_HEADER]: wrong, [COUPLE_EMAIL_HEADER]: "couple@example.com" }),
    );

    expect(error._tag).toBe("Unauthorized");
  }),
);

it.effect("rejects the right key when no couple email comes with it", () =>
  Effect.gen(function* () {
    const error = yield* Effect.flip(authorize({ [SERVER_KEY_HEADER]: KEY }));

    expect(error._tag).toBe("Unauthorized");
  }),
);

it.effect("rejects a key of a different length without throwing", () =>
  Effect.gen(function* () {
    for (const key of ["", KEY.slice(1), `${KEY}0`]) {
      const error = yield* Effect.flip(
        authorize({ [SERVER_KEY_HEADER]: key, [COUPLE_EMAIL_HEADER]: "couple@example.com" }),
      );
      expect(error._tag).toBe("Unauthorized");
    }
  }),
);

it.effect("rejects everyone when the server's own key is empty", () =>
  Effect.gen(function* () {
    const emptyKey = { get: Effect.succeed(Redacted.make("")) };
    const error = yield* Effect.flip(
      authorizeCouple(emptyKey, Headers.fromInput({ [SERVER_KEY_HEADER]: "", [COUPLE_EMAIL_HEADER]: "couple@example.com" })),
    );

    expect(error._tag).toBe("Unauthorized");
  }),
);

it.effect("lets a request through the /api route only when it carries the key", () =>
  Effect.gen(function* () {
    const carries = (headers: Record<string, string>) => carriesServerKey(serverKey, Headers.fromInput(headers));

    expect(yield* carries({ [SERVER_KEY_HEADER]: KEY })).toBe(true);
    expect(yield* carries({})).toBe(false);
    expect(yield* carries({ [SERVER_KEY_HEADER]: "3f9c".repeat(15) + "0000" })).toBe(false);
    expect(
      yield* carriesServerKey({ get: Effect.succeed(Redacted.make("")) }, Headers.fromInput({ [SERVER_KEY_HEADER]: "" })),
    ).toBe(false);
  }),
);
