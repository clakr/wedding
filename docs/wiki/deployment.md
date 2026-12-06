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

Related: [decisions](decisions.md).
