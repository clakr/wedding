---
status: accepted
---

# Alchemy v2 and a monorepo for infrastructure

The site needs D1, Cloudflare Access and later R2 alongside the Worker, so we declare all Cloudflare resources in code with Alchemy v2 instead of wrangler config plus dashboard setup. This also replaces the `@astrojs/cloudflare` adapter. Alchemy v2 was still a beta (`2.0.0-beta.88`, December 2026) built on Effect 4, and waiting for a stable release was the recommended alternative. We chose it anyway because it shapes how the app is structured, and switching later would mean migrating more live resources. The repo becomes a pnpm-workspace monorepo: the public site in `apps/website`, the admin in `apps/admin` and shared database code in `packages/db` (superseded by [ADR 0002](0002-alchemy-domain-model.md): `packages/domain` and `packages/server`).

## Consequences

- `wrangler.jsonc` and `@astrojs/cloudflare` go away; local development runs through `alchemy dev`.
- Admin emails and other secrets come from config, never literals in `alchemy.run.ts`, because the repo is public.
- Beta releases ship every one to three weeks, so pin the version and upgrade deliberately.
