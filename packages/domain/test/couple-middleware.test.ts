import { expect, it } from "@effect/vitest";
import { holdsServerKey, SERVER_KEY_ENV } from "../src/couple.middleware.ts";

it("spots a Worker env that was given the server key", () => {
  expect(holdsServerKey({ SERVER: {}, [SERVER_KEY_ENV]: "secret" })).toBe(true);
});

it("spots the server key even when its value is empty", () => {
  expect(holdsServerKey({ [SERVER_KEY_ENV]: "" })).toBe(true);
});

it("passes a Worker env with only the server binding", () => {
  expect(holdsServerKey({ SERVER: {} })).toBe(false);
});
