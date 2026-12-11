---
status: accepted
---

# The domain is an @alchemy.run/domain model on Durable Objects

We already depend on Alchemy for infrastructure, so the user chose to use its domain layer too instead of a plain module over D1 (ticket #5, 2026-12-07). Invitations and Personal links are event-sourced aggregates, hosted on Durable Objects by a separate server Worker, which has no URL of its own. D1 holds only projections, such as the admin's Invitation directory, that queries across many Invitations read. This supersedes `packages/db` from [ADR 0001](0001-alchemy-v2-monorepo.md). The packages are now `packages/domain` (the pure model) and `packages/server` (hosting and adapters).

## Considered options

- **A plain domain module with D1 as the store** (the original spec): simpler, but the user wanted to use Alchemy fully.
- **Hosting the model inside the admin Worker:** one Worker fewer, but the website's backend would then live behind the admin's Access app, and the admin is a TanStack Start Worker rather than the Effect Worker the model expects.

## Consequences

- Events are kept for good unless rewritten. Guest names are recorded in them, so erasing data after the wedding needs a `Domain.Rewrite` or deleting the instances.
- The domain's tests are stories run in memory. Only the D1 adapters are tested against local D1.
- The server trusts its only caller: the admin Worker verifies the Cloudflare Access token on every request and passes the couple's email in a header it always overwrites. The server is reachable only through the admin's service binding (no domain, `workers.dev` off). *(Superseded on 2026-12-10 by the sub-bullets below: the website is a second caller, and the server checks an admin-only key.)*
  - Since ticket #6 (2026-12-10), the website also has a service binding. It calls only `/guest/*`, the Guest Api, which has no couple middleware and serves one query: which Invitation a Personal link code opens. The admin forwards only `/api/*`, so neither caller reaches the other's Api. *(Superseded by the next bullet: this held only by convention.)*
  - Since 2026-12-10, the server requires an admin-only key on `/api/*`. Alchemy's `Random` mints it once per stage and keeps it in state. Only the server and the admin receive it, as a secret env value. The admin always overwrites the `x-wedding-server-key` header with it, and `CoupleAccess` returns an `Unauthorized` error in the RPC response unless that header matches, whatever the couple email header says. The website doesn't receive the key, so it can't reach the Admin Api.
  - Since 2026-12-10, the website enforces this: its middleware answers 500 to every request that reaches its Worker if its env holds `SERVER_KEY`, so a misbinding fails on the first request in `alchemy dev`. Static assets and prerendered pages skip the middleware, but they can't read the Worker's env. A page marked `prerender = true` would only be checked at build time.
  - Since 2026-12-11, the server also checks the key on the `/api/*` route (`routeServerRequest`), before the Admin Api sees the request, and answers a real HTTP 401 without it. An admin command or query that forgot `middleware: [CoupleAccess]` is still covered. The middleware keeps checking the key and provides the couple's email.
