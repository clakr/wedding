import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import { Stack } from "alchemy/Stack";
import * as Effect from "effect/Effect";
import { fileURLToPath } from "node:url";

export default Alchemy.Stack(
  "wedding",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { stage } = yield* Stack;
    const prod = stage === "prod";

    const website = yield* Cloudflare.Website.Astro("Website", {
      rootDir: fileURLToPath(new URL("./apps/website", import.meta.url)),
      name: prod ? "wedding-website" : undefined,
      domain: prod ? "wedding.ckt.fyi" : undefined,
      workersDev: false,
      sessionKVBindingName: false,
      observability: { enabled: true },
    });

    return { websiteUrl: website.url };
  }),
);
