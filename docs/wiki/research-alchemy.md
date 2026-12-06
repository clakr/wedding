# Research: Alchemy (alchemy.run) for infrastructure

Source: subagent session `ses_db503b5a6ffeH7mMDcnjsdsoOn`, 2026-12-06. The user is considering it; nothing is decided.

## Findings (as of 2026-12-06)

- **Version:** npm `alchemy@latest` is `2.0.0-beta.88` (2026-12-03). There is no stable 2.0. v1 (`0.x`) stopped at `0.94.0` (2026-08-01), and the docs now cover only v2. v2 is built on Effect 4 (`effect ~4.2.0`). Apache-2.0. Betas ship every 1–3 weeks.
- **Covers everything phase 1 needs:** `Cloudflare.Website.Astro` (peer `astro ^7.4.0`), custom domains, D1 with migrations (applied on deploy), R2, Turnstile widgets, and Zero Trust Access applications, policies and groups.
- **Admin protection:** the Worker's `access` prop protects the whole Worker, so `/admin` would need a separate `Access.Application` with `domain: "wedding.ckt.fyi/admin"`. Path-scoped use was not verified.
- **Replaces wrangler:** it uses its own adapter, so `adapter: cloudflare()` must be removed and `wrangler.jsonc` becomes unused. Local dev runs through `alchemy dev`. Binding types come from `Cloudflare.InferEnv`.
- **State:** local `.alchemy/` (must be gitignored; it holds secrets, unencrypted unless an encryption layer is added) or a remote state store, which adds an `alchemy-state-store` Worker on workers.dev.
- **Public-repo risk:** Access policies are written in `alchemy.run.ts`, so admin emails must come from config (`Config.String`) or a dashboard-made Access Group looked up by name.
- **Auth:** its own login profile (OAuth or API token), not wrangler's. Zero Trust scopes must be picked on the consent screen.
- **Migration cost:** the live `wedding` Worker and its custom domain were made by wrangler, so they'd need adopting (`--adopt`) or recreating. The default stage name contains the OS username, so production should use `--stage prod`.
- **Open issues:** #1293 and #1294 (Astro builds). Not verified: path-scoped Access, default OAuth scopes, pinning the Worker name, behaviour on Astro 7.4.14.

## Verified while doing ticket #2 (2026-12-06)

The "not verified" items above, checked against `2.0.0-beta.88`:

- **Pinning the Worker name:** works. `name` on the Worker or Website props sets the physical name; without it Alchemy derives one from stack, stage and logical ID. We pin `wedding-website` for `prod` only.
- **Astro 7.4.14:** builds and deploys with `Cloudflare.Website.Astro`, both under `alchemy dev` and to production. The only noise is a harmless Vite `INEFFECTIVE_DYNAMIC_IMPORT` warning. `adapter` must not be set in `astro.config.*`. A session KV is provisioned unless `sessionKVBindingName: false`.
- **Default OAuth scopes:** the prompt defaults to **All Scopes**. "Basic" covers the Developer Platform plus zone read but **not** Zero Trust; "Custom" pre-selects the profile's current scopes. Phase 1 uses Basic plus the Access scopes (see [deployment](deployment.md)).
- **Remote state store:** `Cloudflare.state()` uses one `alchemy-state-store` Worker per account, on workers.dev. An outdated store blocks plans until `alchemy state bootstrap --backend cloudflare` upgrades it.
- Path-scoped Access is no longer relevant: admin gets its own hostname (see [decisions](decisions.md)).

## Subagent recommendation

Good fit if the user accepts a frequently-updated beta. Otherwise keep wrangler for the Worker, D1 and R2, and create Turnstile and Access once in the dashboard.
