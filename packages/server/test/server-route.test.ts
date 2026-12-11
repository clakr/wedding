import { expect, it } from "@effect/vitest";
import { SERVER_KEY_HEADER } from "@wedding/domain/couple.middleware";
import * as Effect from "effect/Effect";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Redacted from "effect/Redacted";
import { routeServerRequest } from "../src/server-route.ts";

const KEY = "3f9c".repeat(16);
const serverKey = { get: Effect.succeed(Redacted.make(KEY)) };
const apis = {
  admin: Effect.succeed(HttpServerResponse.text("admin")),
  guest: Effect.succeed(HttpServerResponse.text("guest")),
};

const send = (path: string, headers: Record<string, string> = {}) =>
  routeServerRequest(serverKey, apis).pipe(
    Effect.provideService(
      HttpServerRequest.HttpServerRequest,
      HttpServerRequest.fromWeb(new Request(`http://server${path}`, { method: "POST", headers })),
    ),
  );

it.effect("refuses /api/* without the key before the Admin Api sees it", () =>
  Effect.gen(function* () {
    expect((yield* send("/api/")).status).toBe(401);
    expect((yield* send("/api/", { [SERVER_KEY_HEADER]: "nope" })).status).toBe(401);
  }),
);

it.effect("hands /api/* with the key to the Admin Api", () =>
  Effect.gen(function* () {
    const response = yield* send("/api/", { [SERVER_KEY_HEADER]: KEY });

    expect(response.status).toBe(200);
    expect(response).toEqual(HttpServerResponse.text("admin"));
  }),
);

it.effect("hands /guest/* to the Guest Api without a key", () =>
  Effect.gen(function* () {
    expect(yield* send("/guest/")).toEqual(HttpServerResponse.text("guest"));
  }),
);

it.effect("answers 404 to anything else, including /api without its slash", () =>
  Effect.gen(function* () {
    expect((yield* send("/api", { [SERVER_KEY_HEADER]: KEY })).status).toBe(404);
    expect((yield* send("/API/", { [SERVER_KEY_HEADER]: KEY })).status).toBe(404);
    expect((yield* send("/")).status).toBe(404);
  }),
);
