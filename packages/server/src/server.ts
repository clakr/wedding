import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import { AdminApi } from "@wedding/domain/admin-api.api";
import { GuestApi } from "@wedding/domain/guest-api.api";
import { InvitationDirectoryStore } from "@wedding/domain/invitation/invitation-directory-store";
import { Wedding, WeddingHandlers } from "@wedding/domain/wedding.model";
import * as Effect from "effect/Effect";
import { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import { CoupleAccessLive } from "./couple-access.ts";
import { makeD1InvitationDirectoryStore } from "./d1-invitation-directory-store.ts";
import { Database } from "./database.ts";

const D1InvitationDirectoryStoreLive = Layer.effect(
  InvitationDirectoryStore,
  Effect.gen(function* () {
    const db = yield* Cloudflare.D1.QueryDatabase(Database);
    return makeD1InvitationDirectoryStore(db.raw);
  }),
);

/** One Layer: the middleware, the hosted model, and every adapter it needs. */
const WeddingLive = CoupleAccessLive.pipe(
  Layer.provideMerge(Wedding.layer(WeddingHandlers)),
  Layer.provideMerge(D1InvitationDirectoryStoreLive),
  Layer.provide(Layer.mergeAll(DomainCloudflare.layerDurableObjects(), Cloudflare.D1.QueryDatabaseBinding)),
);

/**
 * Hosts the Wedding model. It has no URL of its own: the admin and the website reach it over
 * service bindings. The admin forwards only `/api/*`, with the couple's email; the website calls
 * only `/guest/*`, the Guest Api, which has no couple powers.
 */
export default class Server extends Cloudflare.Worker<Server>()(
  "Server",
  { main: import.meta.url, workersDev: false, observability: { enabled: true } },
  Effect.gen(function* () {
    const adminApi = yield* AdminApi;
    const guestApi = yield* GuestApi;
    return {
      fetch: Effect.gen(function* () {
        const request = yield* HttpServerRequest;
        const { pathname } = new URL(request.url, "http://localhost");
        if (pathname.startsWith("/api/")) return yield* adminApi.fetch;
        if (pathname.startsWith("/guest/")) return yield* guestApi.fetch;
        return HttpServerResponse.text("Not Found", { status: 404 });
      }),
    };
  }).pipe(Effect.provide(WeddingLive)),
) {}
