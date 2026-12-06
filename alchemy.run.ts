import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { Stack as CurrentStack } from "alchemy/Stack";
import * as Effect from "effect/Effect";
import { fileURLToPath } from "node:url";

export default Alchemy.Stack(
  "wedding",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { stage } = yield* CurrentStack;
    const prodIdentity =
      stage === "prod" ? { name: "wedding-website", domain: "wedding.ckt.fyi" } : {};

    const website = yield* Cloudflare.Website.Astro("Website", {
      rootDir: fileURLToPath(new URL("./apps/website", import.meta.url)),
      ...prodIdentity,
      workersDev: false,
      sessionKVBindingName: false,
      observability: { enabled: true },
    });

    return { websiteUrl: website.url };
  }),
);
