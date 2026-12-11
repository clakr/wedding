import { GuestApi } from "@wedding/domain/guest-api.api";
import { env } from "cloudflare:workers";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";

export type Opening<A> =
  | { readonly _tag: "Opened"; readonly value: A }
  | { readonly _tag: "NotFound" }
  | { readonly _tag: "Unavailable" };

/** The host name is never resolved. */
export const GuestApiClient = GuestApi.layerClientHttp("http://server/guest").pipe(
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(Layer.succeed(FetchHttpClient.Fetch, (input, init) => env.SERVER.fetch(input, init))),
);

/** Built per request: Workers can't share I/O. */
export const askGuestApiAboutCode = <A, E extends { readonly _tag: string }>(
  request: Effect.Effect<A, E, typeof GuestApi.Client.Identifier>,
): Promise<Opening<A>> =>
  Effect.runPromise(
    request.pipe(
      Effect.map((value) => ({ _tag: "Opened", value }) as const),
      Effect.catchIf(
        (error): error is E => error._tag === "PersonalLinkNotFound",
        () => Effect.succeed({ _tag: "NotFound" } as const),
      ),
      Effect.catchCause((cause) =>
        Effect.logError("The Guest Api couldn't answer about a Personal link code", cause).pipe(
          Effect.as({ _tag: "Unavailable" } as const),
        ),
      ),
      Effect.provide(GuestApiClient),
    ),
  );

export const openPersonalLink = (code: string) =>
  askGuestApiAboutCode(
    Effect.gen(function* () {
      const api = yield* GuestApi.Client;
      const { guests } = yield* api.PersonalLinkInvitation({ code });
      return { guests };
    }),
  );

const names = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

export const guestNames = (guests: ReadonlyArray<string>) => names.format(guests);
