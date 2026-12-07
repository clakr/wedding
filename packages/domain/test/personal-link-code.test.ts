import { expect, it } from "@effect/vitest";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import { newPersonalLinkCode } from "../src/personal-link/personal-link-code.ts";

it.effect("generates distinct 22-character URL-safe codes", () =>
  Effect.gen(function* () {
    const codes = yield* Effect.replicateEffect(newPersonalLinkCode, 1000);

    expect(new Set(codes).size).toBe(1000);
    for (const code of codes) expect(code).toMatch(/^[A-Za-z0-9_-]{22}$/);
  }).pipe(Effect.provide(SecureRandom.layerWebCrypto)),
);
