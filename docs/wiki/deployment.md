# Deployment

Source: deploy subagent report, session `ses_db524f4efffe5iKLEj8wINQ26e`, 2026-12-06.

## First deployment (2026-12-06)

- On 2026-12-06, the site was deployed to **Cloudflare Workers** as the worker `wedding` (version `ac9417e0-313b-44ff-8048-fe586aa58d57`), on the custom domain **https://wedding.ckt.fyi**. The URL returned HTTP 200 (also checked by the assistant). At that point it served only the placeholder page from the scaffold.
- The `ckt.fyi` zone was already on the user's Cloudflare account. Wrangler created the custom domain itself; no DNS changes were needed.
- The `workers.dev` URL was off, which Wrangler does by default when a custom domain is set. `workers_dev: false` was then added to the config to make this explicit. That change was not yet deployed.
- How it was set up, as of the commit that added `wrangler.jsonc`:
  - `@astrojs/cloudflare` 14.4.10 as the adapter.
  - `wrangler.jsonc` with entry `@astrojs/cloudflare/entrypoints/server`, assets in `./dist`, the `nodejs_compat` flag, observability on, and source maps uploaded.
  - No account ID or secrets are committed; Wrangler's own login is used instead.
  - `session: false` in `astro.config.mjs`, so no KV namespace is created.
  - The adapter's default `IMAGES` binding is kept but not used yet.
  - Deploy with `pnpm deploy` (`astro build && wrangler deploy`).
- Choices the subagent made on its own judgment:
  - Followed the Astro adapter docs rather than Cloudflare's Astro guide, which still showed the older `_worker.js` setup.
  - Left out the `wrangler types` scripts until there are bindings that need them, such as D1.
- Follow-ups:
  - `pnpm approve-builds` for esbuild and workerd (only a warning).
  - Decide whether to keep the `IMAGES` binding.
- **Superseded on 2026-12-06** by the Alchemy move below. The `wedding` Worker, `wrangler.jsonc`, `@astrojs/cloudflare` and `pnpm deploy` no longer exist; the `IMAGES` and esbuild follow-ups are moot.

## Alchemy v2 deployment (2026-12-06, ticket #2)

Source: the assistant's own work on [#2](https://github.com/clakr/wedding/issues/2).

- **Layout:** pnpm workspace (`pnpm-workspace.yaml`: `apps/*`, `packages/*`). The site is `apps/website` (`@wedding/website`). One Alchemy Stack, `wedding`, in `alchemy.run.ts` at the repo root.
- **Versions:** `alchemy`, `@alchemy.run/cloudflare` and `@alchemy.run/frontend-frameworks` pinned to exactly `2.0.0-beta.88`; `effect` and `@effect/platform-node` pinned to exactly `4.2.0` too, since Alchemy is built on them. pnpm warns that some `@distilled.cloud/*` packages want `effect ~4.1.7`; it works anyway.
- **Production:** stage `prod`. The Worker is `wedding-website` (version `009c4091…`, created 14:03 UTC) on the custom domain wedding.ckt.fyi, `workers.dev` off (its URL returns 404), observability on, no session KV. The custom domain and Worker name are only set for `prod`; other stages get Alchemy's derived names and no domain.
- **Commands (repo root):**
  - `pnpm dev` → `alchemy dev` (stage `dev_<user>`), site at http://localhost:1337, everything local.
  - `pnpm plan:prod` / `pnpm deploy:prod` → `alchemy plan|deploy --stage prod`. Not `pnpm deploy`: that name is taken by pnpm's own built-in command (caught in code review; the script was first named `deploy`).
  - Changing `pnpm-lock.yaml` makes the next plan show the Website as "update", because Alchemy hashes the lockfile to decide whether to rebuild.
  - `pnpm typecheck` → `tsc` for `alchemy.run.ts` plus `astro check` in the website.
- **Switch-over:** the old wrangler `wedding` Worker (version `ac9417e0…`) was deleted with `wrangler delete`, then `alchemy deploy` ran straight away. The site was down for about 30 seconds and returned 200 right after. A second `plan` showed no changes.
- **State:** the account's Cloudflare state store Worker `alchemy-state-store` (it already existed from the user's earlier Alchemy use; the profile dates from 2026-11-05; it was v8) was upgraded to v9 with `alchemy state bootstrap --backend cloudflare`, with the user's approval. It lives on the account's workers.dev subdomain and is token-protected. `.alchemy/` (local dev data) is gitignored.
- **Auth:** Alchemy's own OAuth profile (`~/.alchemy/profiles/default`), not wrangler's. On 2026-12-06 the user re-signed in with **Custom** scopes: Alchemy's "Basic" set (all Developer Platform scopes, zone read, SSL, AI) plus Access read/write, Access apps, identity providers, groups and org read. The assistant pre-filled that list by editing the profile's `scopes` field before the prompt; its temporary backup of the old profile was deleted after the new sign-in worked.
- **Source maps:** the wrangler setup uploaded source maps; Alchemy beta.88 has no Worker option for it, so production stack traces point at bundled code.
- **Gotcha:** killing `alchemy dev` from a script with `pkill -f "alchemy dev"` left its sidecar, Vite runner and workerd running. Stop it with Ctrl-C, or kill those child processes too.
- **Wrangler** is no longer a dependency. It was used once via `pnpm dlx wrangler@4` to delete the old Worker.

## Admin app (2026-12-06, ticket #4)

Source: the assistant's own work on [#4](https://github.com/clakr/wedding/issues/4).

- **App:** `apps/admin` (`@wedding/admin`), TanStack Start rendered on the client (root route `ssr: false`), with no UI kit yet. Alchemy deploys it with `Cloudflare.Website.Vite`. Its Worker is `wedding-admin` on admin.wedding.ckt.fyi in `prod` with `workers.dev` off. `pnpm typecheck` now also runs `tsc` in the admin (supersedes "in the website" above). `src/routeTree.gen.ts` is generated by the Start plugin on dev and build, and it's committed so typecheck works on a fresh clone.
- **Protection:** an Access self-hosted application for the hostname, with the account's one-time-PIN identity provider and an allow policy for `ADMIN_EMAILS`. The Worker checks the Access JWT on every request, assets included. See [decisions](decisions.md) for why.
- **Deploy-time config:** the gitignored `.env` at the repo root, which Alchemy loads, must hold `ADMIN_EMAILS=a@x,b@y` and `ACCESS_TEAM_DOMAIN=<team>.cloudflareaccess.com`. `deploy:prod` and `plan:prod` stop with a config error if either is missing or malformed. `alchemy dev` doesn't need them.
- **Local:** `pnpm dev` serves the admin on the next free port after the website (1338) and signs every request in as `dev@localhost`.
- **Gotcha (superseded 2026-12-07):** the one-time-PIN IdP is a singleton per account, and Alchemy owns it. Destroying the `prod` stage would delete it, along with any other Access app's PIN login on the account. Since 2026-12-07 the stack only looks it up, so this no longer applies (see [decisions](decisions.md)).
- **Account-wide Access settings** (organisation name and login design, team domain, login methods, groups) are shared by every app on the account. They are managed in the dashboard, not by this stack. Alchemy's sign-in can read the organisation but not write it.
- **Gotcha:** Start's SPA mode and prerendering don't build under Alchemy's Cloudflare plugin: the prerender looks for `dist/server/server.js`, which isn't emitted. Use `ssr: false` instead.
- **Gotcha:** don't set `runWorkerFirst` outside `prod`. Under `alchemy dev` it sends Vite's dev modules to the Worker, which returns 404 for them, so the client never boots.

Related: [decisions](decisions.md), [Alchemy research](research-alchemy.md).

## Server Worker and D1 (2026-12-07, ticket #5)

- `packages/server/src/server.ts` is an Effect-style `Cloudflare.Worker`. It hosts the `Wedding` model on Durable Objects (one class, `Wedding.Domain`) and serves `AdminApi` under `/api/`. It has `workersDev: false` and no domain. Its only way in is the admin's `SERVER` service binding.
- The admin Worker forwards `/api/*` to `SERVER` after its Access check. It sets the `x-wedding-couple-email` header, always overwriting it; the server rejects calls without it.
  - Since 2026-12-10 the admin also overwrites `x-wedding-server-key` with `SERVER_KEY`, a `Random("ServerKey")` secret bound only to the server and the admin (`packages/server/src/server-key.ts`). Without the matching key, the server answers `/api/*` with an `Unauthorized` error in the RPC response. The website doesn't get it.
- The stack registers `DomainCloudflare.providers()` next to `Cloudflare.providers()`. Without it, the deploy fails with no provider for `Cloudflare.Domain.Backfill`.
- D1 (`packages/server/src/database.ts`) gets its migrations from `packages/server/migrations`, resolved from the repo root where `alchemy` runs. Only the server binds it.
- **Gotcha:** an applied migration file must never be edited. Alchemy fails on a rewritten history. For a dev-only reset, `alchemy state rm wedding/dev_<user>/Database` recreates the local database on the next `pnpm dev`. Never do that on `prod`.
- `pnpm dev` on 2026-12-07 used port 1337 for the website, 1338 for the server and 1339 for the admin. Read the ports from the log; they move.

## Deploy script renamed (2026-12-11)

- The user asked for a `deploy` package script, run as `pnpm run deploy`. `pnpm deploy` on its own still runs pnpm's built-in command, so the `run` is required. `deploy:prod` is renamed to `deploy`; it still runs `alchemy deploy --stage prod`. `plan:prod` is renamed to `plan` too (`pnpm plan` or `pnpm run plan`; pnpm has no built-in `plan`); there's no plan for dev, since `alchemy dev` doesn't plan. This supersedes the `deploy:prod` and `plan:prod` names above (Commands, Deploy-time config).
