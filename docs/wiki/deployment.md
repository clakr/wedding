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

Related: [decisions](decisions.md), [Alchemy research](research-alchemy.md).
