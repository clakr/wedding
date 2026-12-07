# AGENTS.md

## ui-sdk

Both apps share the shadcn components, built on ui-sdk, and the theme in `packages/ui`. Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `packages/ui/node_modules/@ui-sdk/react/docs/llms.txt`.

To build a new component, also search `packages/ui/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## Effect

This repository uses the Effect Typescript library.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md` **completely**, and follow the links in the file when required.

If you need to learn more about particular Effect apis and concepts that the guide doesn't cover, search through the source code in `node_modules/effect/src`.

Don't upgrade `effect` on its own: it must stay on the version the pinned Alchemy release expects.

## Alchemy

Infrastructure is declared with Alchemy v2 (beta) in `alchemy.run.ts`. Before changing it, read `https://alchemy.run/llms.txt` and the pages it links to, and check the installed source in `node_modules/alchemy/src` and `node_modules/@alchemy.run/cloudflare/src`, which match the pinned version.

For the domain model in `@alchemy.run/domain` (see `docs/adr/0002-alchemy-domain-model.md`), follow the `alchemy-domain` skill. Where it differs from the copy shipped in `packages/domain/node_modules/@alchemy.run/domain/skills/alchemy-domain`, the shipped copy matches the pinned version and wins.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `clakr/wedding`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
