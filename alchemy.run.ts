import * as Cloudflare from "@alchemy.run/cloudflare";
import * as DomainCloudflare from "@alchemy.run/domain/Cloudflare";
import Server from "@wedding/server/server";
import * as Alchemy from "alchemy";
import { Stack as CurrentStack } from "alchemy/Stack";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { fileURLToPath } from "node:url";

const ADMIN_DOMAIN = "admin.wedding.ckt.fyi";

const adminEmails = Config.Array(
  Schema.Trim.check(Schema.isPattern(/^[^@\s]+@[^@\s]+$/)),
  "ADMIN_EMAILS",
);

const accessTeamDomain = Config.schema(
  Schema.String.check(Schema.isPattern(/^[a-z0-9-]+\.cloudflareaccess\.com$/)),
  "ACCESS_TEAM_DOMAIN",
);

const adminAccessEnv = Effect.gen(function* () {
  const emails = yield* adminEmails;
  const oneTimePin = Cloudflare.Access.IdentityProvider.lookup({ type: "onetimepin" });
  const adminApp = yield* Cloudflare.Access.Application("AdminAccess", {
    type: "self_hosted",
    name: "Wedding admin",
    domain: ADMIN_DOMAIN,
    allowedIdps: [oneTimePin.identityProviderId],
    autoRedirectToIdentity: true,
    sessionDuration: "24h",
    appLauncherVisible: false,
    sameSiteCookieAttribute: "lax",
    httpOnlyCookieAttribute: true,
    enableBindingCookie: true,
    policies: [
      { name: "Couple", decision: "allow", include: emails.map((email) => ({ email })) },
    ],
  });
  return {
    ACCESS_AUD: adminApp.aud,
    ACCESS_TEAM_DOMAIN: yield* accessTeamDomain,
  };
});

export default Alchemy.Stack(
  "wedding",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), DomainCloudflare.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { stage } = yield* CurrentStack;
    const isProd = stage === "prod";

    const server = yield* Server;

    const website = yield* Cloudflare.Website.Astro("Website", {
      rootDir: fileURLToPath(new URL("./apps/website", import.meta.url)),
      ...(isProd ? { name: "wedding-website", domain: "wedding.ckt.fyi" } : {}),
      workersDev: false,
      sessionKVBindingName: false,
      observability: { enabled: true },
    });

    const admin = yield* Cloudflare.Website.Vite("Admin", {
      rootDir: fileURLToPath(new URL("./apps/admin", import.meta.url)),
      ...(isProd
        ? {
            name: "wedding-admin",
            domain: ADMIN_DOMAIN,
            assets: { runWorkerFirst: true },
            env: yield* adminAccessEnv,
          }
        : {}),
      main: "src/worker.ts",
      workersDev: false,
      observability: { enabled: true },
    });

    return { websiteUrl: website.url, adminUrl: admin.url };
  }),
);
