import * as Effect from "effect/Effect";
import { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { carriesServerKey, type ServerKey } from "./couple-access.ts";

export const routeServerRequest = <EA, RA, EG, RG>(
  serverKey: ServerKey["Service"],
  apis: {
    readonly admin: Effect.Effect<HttpServerResponse.HttpServerResponse, EA, RA>;
    readonly guest: Effect.Effect<HttpServerResponse.HttpServerResponse, EG, RG>;
  },
) =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest;
    const { pathname } = new URL(request.url, "http://localhost");
    if (pathname.startsWith("/api/")) {
      if (!(yield* carriesServerKey(serverKey, request.headers))) {
        return HttpServerResponse.text("Unauthorized", { status: 401 });
      }
      return yield* apis.admin;
    }
    if (pathname.startsWith("/guest/")) return yield* apis.guest;
    return HttpServerResponse.text("Not Found", { status: 404 });
  });
