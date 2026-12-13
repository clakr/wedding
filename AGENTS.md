<!-- intent-skills:start -->
## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:
- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# AGENTS.md

## ui-sdk

Both apps share the shadcn components, built on ui-sdk, and the theme in `packages/ui`. Before using ui-sdk, load its skill with `pnpm exec intent load @ui-sdk/core#ui-sdk`, and read `packages/ui/node_modules/@ui-sdk/react/docs/llms.txt`.

To build a new component, also search `packages/ui/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## Effect

This repository uses the Effect Typescript library.

Before writing any Effect code, first read `node_modules/effect/AGENTS.md` **completely**, and follow the links in the file when required.

If you need to learn more about particular Effect apis and concepts that the guide doesn't cover, search through the source code in `node_modules/effect/src`.

Don't upgrade `effect` on its own: it must stay on the version the pinned Alchemy release expects.

## Alchemy

Infrastructure is declared with Alchemy v2 (beta) in `alchemy.run.ts`. Before changing it, read `https://alchemy.run/llms.txt` and the pages it links to, and check the installed source in `node_modules/alchemy/src` and `node_modules/@alchemy.run/cloudflare/src`, which match the pinned version.

For the domain model in `@alchemy.run/domain` (see `docs/adr/0002-alchemy-domain-model.md`), load its skill with `pnpm exec intent load @alchemy.run/domain#alchemy-domain`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `clakr/wedding`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### UI screenshot pass

Any change to what the admin or the website renders gets a screenshot pass of every state, desktop and mobile, before the code reviews. See `docs/agents/ui-screenshots.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
