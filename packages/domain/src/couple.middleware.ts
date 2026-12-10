import * as RpcMiddleware from "effect/rpc/RpcMiddleware";
import * as Schema from "effect/Schema";
import { CurrentCouple } from "./current-couple.context.ts";

/**
 * Carries the couple's email from the admin Worker, which verifies their Cloudflare
 * Access token and always overwrites this header before forwarding to the server.
 */
export const COUPLE_EMAIL_HEADER = "x-wedding-couple-email";

export const SERVER_KEY_HEADER = "x-wedding-server-key";

export const SERVER_KEY_ENV = "SERVER_KEY";

export const holdsServerKey = (env: object) => SERVER_KEY_ENV in env;

/** The request didn't come through the admin's Access check. */
export class Unauthorized extends Schema.TaggedError<Unauthorized>()(
  "Unauthorized",
  {},
  { httpApiStatus: 401 },
) {}

/** Admin requests: the couple, signed in through Cloudflare Access. */
export class CoupleAccess extends RpcMiddleware.Service<CoupleAccess, { provides: CurrentCouple }>()(
  "Wedding/CoupleAccess",
  { error: Unauthorized },
) {}
