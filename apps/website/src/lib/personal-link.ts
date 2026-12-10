import { GuestApi } from "@wedding/domain/guest-api.api";
import { env } from "cloudflare:workers";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";

export type OpenedInvitation =
  | { readonly _tag: "Opened"; readonly guests: ReadonlyArray<string> }
  | { readonly _tag: "NotFound" }
  | { readonly _tag: "Unavailable" };

/** The Guest Api over the SERVER service binding. The host name is never resolved. */
const GuestApiClient = GuestApi.layerClientHttp("http://server/guest").pipe(
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(Layer.succeed(FetchHttpClient.Fetch, (input, init) => env.SERVER.fetch(input, init))),
);

/**
 * Which Invitation a Personal link code opens now, asked of the server on every request so a
 * cancelled or replaced code stops working at once. Built per request: Workers can't share I/O.
 */
export const openPersonalLink = (code: string): Promise<OpenedInvitation> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      const { guests } = yield* api.PersonalLinkInvitation({ code });
      return { _tag: "Opened", guests } as const;
    }).pipe(
      Effect.catchTag("PersonalLinkNotFound", () => Effect.succeed({ _tag: "NotFound" } as const)),
      Effect.catchCause((cause) =>
        Effect.logError("Couldn't open a Personal link", cause).pipe(
          Effect.as({ _tag: "Unavailable" } as const),
        ),
      ),
      Effect.provide(GuestApiClient),
    ),
  );

const names = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

/** "Maria Santos and Jose Santos". */
export const guestNames = (guests: ReadonlyArray<string>) => names.format(guests);
