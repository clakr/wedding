import * as Cloudflare from "@alchemy.run/cloudflare";
import { Stack } from "alchemy/Stack";
import * as Effect from "effect/Effect";

/** Holds the projections the model writes outside itself, such as the Invitation directory. */
export const Database = Effect.gen(function* () {
  const { stage } = yield* Stack;
  return yield* Cloudflare.D1.Database("Database", {
    ...(stage === "prod" ? { name: "wedding" } : {}),
    primaryLocationHint: "apac",
    migrations: "packages/server/migrations",
  });
});
