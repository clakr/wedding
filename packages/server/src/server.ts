import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import { AdminApi } from "@wedding/domain/admin-api.api";
import { GuestApi } from "@wedding/domain/guest-api.api";
import { InvitationDirectoryStore } from "@wedding/domain/invitation/invitation-directory-store";
import { RsvpBookStore } from "@wedding/domain/rsvp/rsvp-book-store";
import { Wedding, WeddingHandlers } from "@wedding/domain/wedding.model";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { CoupleAccessLive, ServerKey } from "./couple-access.ts";
import { routeServerRequest } from "./server-route.ts";
import { makeD1InvitationDirectoryStore } from "./d1-invitation-directory-store.ts";
import { makeD1RsvpBookStore } from "./d1-rsvp-book-store.ts";
import { Database } from "./database.ts";
import { serverKeyEnv } from "./server-key.ts";

const D1StoresLive = Layer.effectContext(
  Effect.gen(function* () {
    const db = yield* Cloudflare.D1.QueryDatabase(Database);
    return Context.make(InvitationDirectoryStore, makeD1InvitationDirectoryStore(db.raw)).pipe(
      Context.add(RsvpBookStore, makeD1RsvpBookStore(db.raw)),
    );
  }),
);

/** One Layer: the middleware, the hosted model, and every adapter it needs. */
const WeddingLive = CoupleAccessLive.pipe(
  Layer.provideMerge(ServerKey.fromEnv),
  Layer.provideMerge(Wedding.layer(WeddingHandlers)),
  Layer.provideMerge(D1StoresLive),
  Layer.provide(Layer.mergeAll(DomainCloudflare.layerDurableObjects(), Cloudflare.D1.QueryDatabaseBinding)),
);

export default class Server extends Cloudflare.Worker<Server>()(
  "Server",
  Effect.gen(function* () {
    return {
      main: import.meta.url,
      workersDev: false,
      observability: { enabled: true },
      env: yield* serverKeyEnv,
    };
  }),
  Effect.gen(function* () {
    const adminApi = yield* AdminApi;
    const guestApi = yield* GuestApi;
    const serverKey = yield* ServerKey;
    return {
      fetch: routeServerRequest(serverKey, { admin: adminApi.fetch, guest: guestApi.fetch }),
    };
  }).pipe(Effect.provide(WeddingLive)),
) {}
