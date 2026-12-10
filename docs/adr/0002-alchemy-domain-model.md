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
- The server trusts its only caller: the admin Worker verifies the Cloudflare Access token on every request and passes the couple's email in a header it always overwrites. The server is reachable only through the admin's service binding (no domain, `workers.dev` off).
  - Since ticket #6 (2026-12-10), the website also has a service binding. It calls only `/guest/*`, the Guest Api, which has no couple middleware and serves one query: which Invitation a Personal link code opens. The admin forwards only `/api/*`, so neither caller reaches the other's Api.
