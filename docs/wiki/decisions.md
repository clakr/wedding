# Decisions log

Dated decisions and leanings from the user. Newer entries can supersede older ones; old entries stay as written.

## 2026-12-05

- **Order of work:** the aesthetic phase comes before picking features. The feature list from [functionality inspiration](research-functionality-inspiration.md) is parked.
- **Languages:** one language only. No i18n.
- **Public repo:** only sensitive information stays out of the repo. If that turns out not to be possible, the user would make the repo private instead. Supersedes the open question in [open-source constraints](open-source-constraints.md).
- **Who edits:** the user does about 99.99% of the edits themselves. No non-developer editors.
- **Database:** the user expects to need one.
- **Hosting:** the site will deploy to Cloudflare and use its services wherever possible.
- **Guest identity (leaning, not final):** a link the user creates for each invitation, covering one or more guests. RSVP replies are then tied to that link. See [guest links](guest-links.md).
- **Phase 1:** guests should be able to take part in the "wedding tag". What this means is still to be clarified with the user.
- **CMS (superseded below):** no CMS. Public content goes in Astro content collections in the repo. Sensitive content and guest data go in the database. Guests and links are managed with scripts first; a small admin page can come later. Supersedes the open choice in [CMS options](research-cms-options.md) if the user confirms.

### 2026-12-07 (ticket #5, Invitations and the domain layer)

- **Shared setup moved up (user's choice):**
  - `packages/ui` holds the shadcn ui-sdk components and the theme from `d21caacdc723`, and both apps use it.
  - A pnpm catalog sets the shared versions (Effect and Alchemy must move together). `tsconfig.base.json` holds the shared compiler options, and `pnpm test` at the root runs every package's tests.
  - The website stays on TypeScript 6 and the root on 7, as before.
- **Theme fix:** `web.css` sets `color-scheme: light dark`, which made ui-sdk parts render with dark-mode text on the light theme in a dark-mode OS. An unlayered `color-scheme` rule in `globals.css` now ties them to the app's theme.

### 2026-12-07 (Cloudflare account clean-up)

- **The account is the user's personal one;** every app under `ckt.fyi` is personal. Mini Nova was a work/client spike with nothing live, so the user had it removed rather than moving the wedding to another account.
- **Removed (user-approved):**
  - Mini Nova's Alchemy stage `live_clarktolosa`, destroyed from `~/projects/mininova`: 2 Workers, a workflow and the "Mini Nova" Access app.
  - Its state records, including `dev_clarktolosa`.
  - The dashboard-made "MiniNova Staff" Access group.
  - The "Cloudflare account" login method (user's choice).
  - The Mini Nova repo was bumped to Alchemy beta.88 only for the destroy, then restored to its committed beta.87 files. Redeploying it later would need that upgrade, because the state store is v9.
- **Zero Trust organisation renamed to "ckt.fyi"** with the Mini Nova login design cleared (user's choice). Pending: Alchemy's sign-in can't write organisation settings, so the user makes this change in the dashboard.
- **One-time PIN handed over:** the wedding stack now only looks it up (`IdentityProvider.lookup`) instead of owning it. Its state record was dropped with `alchemy state rm`, the plan showed no changes, and its ID is unchanged. It was renamed "One-time PIN". Destroying the wedding stack no longer removes it (user approved the assistant's recommendation).
- **Pattern for future personal projects:** each app has its own Access application with an explicit `allowedIdps` and its own policy. Account-wide settings (organisation branding, login methods, groups) are never owned by a project stack.
- **Prefer per-app settings over organisation-wide ones** wherever Cloudflare offers both (user's rule). The admin's Access app now sets everything it can explicitly: policy, login methods, auto-redirect, a 24h session, hidden from the App Launcher, `SameSite=Lax`, `HttpOnly`, and the binding cookie (which ties the session to the browser that logged in). Deployed and confirmed through the API.
- **Not settable per app:** the organisation name, login-page header, footer and background, and the team domain are organisation-only in Cloudflare. A per-app logo and custom deny message or page exist in Cloudflare's API but not in Alchemy beta.88's `Access.Application`. Setting them outside Alchemy risks being reset on the next deploy, so they're left alone until Alchemy supports them.

### 2026-12-06 (ticket #4, admin behind Access)

- **Framework:** TanStack Start, rendered on the client, deployed with `Cloudflare.Website.Vite` (user's choice; supersedes the spec's "Single Astro app" for admin).
  - Start's SPA mode can't be used. It prerenders a shell at build time by loading `dist/server/server.js` in Node, but Alchemy's Cloudflare Vite plugin emits `dist/server/index.js`, so the prerender fails. The assistant reproduced this on 2026-12-06 with Alchemy's plugin and builder.
  - Instead, the root route sets `ssr: false`, Start's selective SSR. The Worker renders only the empty `<html>` shell; loaders and components run in the browser, and data comes from server functions (assistant's judgment call).
- **The Worker verifies the `Cf-Access-Jwt-Assertion` header itself** (signature against the team's certs, issuer, and the app's AUD), using `jose`. Cloudflare's `ctx.access` can't be used: per the Workers Access docs (checked 2026-12-06), Workers with static assets run behind a router that doesn't pass `ctx.access` on.
- **Every request goes through the check:** a custom entry (`apps/admin/src/worker.ts`) wraps Start's server entry, and in `prod` `runWorkerFirst: true` sends static assets through it too. Under `alchemy dev` that flag is off, because it would send Vite's dev modules to the Worker, which returns 404 for them. Server functions read the verified email from the `x-wedding-admin-email` request header, which the Worker always overwrites (assistant's judgment calls).
- **Access setup:** a hostname-based self-hosted application on `admin.wedding.ckt.fyi`, rather than Cloudflare's Worker-level Access. It has one inline allow policy named "Couple" listing `ADMIN_EMAILS`, and the account's one-time-PIN IdP as the only login method, with auto-redirect (so there's no IdP picker). Sessions last 24 hours. All are assistant's judgment calls; only the hostname and the one-time code come from the spec.
- **Deploy-time config:** `ADMIN_EMAILS` (comma-separated) and `ACCESS_TEAM_DOMAIN` come from the gitignored `.env` that Alchemy loads. The user adds the emails themselves; the assistant filled in the team domain from the account. Both are only read on stage `prod`.
- **Local stub:** under `alchemy dev` every request is signed in as `dev@localhost`, gated by Vite's `import.meta.env.DEV`, which is false and compiled away in the production build (assistant's judgment call).

### 2026-12-06 (splitting #3)

- **#3 split in two** at the user's request and closed as not planned: #11 (Moss & Merlot theme and home page layout) and #12 (ceremony countdown, which also brings in the shared domain package and Vitest). #12 waits for #11 because both edit the home page, and #6 now waits for both instead of #3 (assistant's judgment calls). Supersedes the #3 blocker noted under "phase 1 spec" below.

### 2026-12-06 (ticket #2, Alchemy move)

- **State store:** upgrade the account's existing `alchemy-state-store` from v8 to v9 rather than run a separate store for the wedding (user's choice).
- **OAuth scopes:** Alchemy "Basic" plus Access scopes, not "All Scopes" (user's choice, assistant's recommendation).
- **Worker name:** `wedding-website` in `prod`, leaving `wedding-admin` free for #4 (assistant's judgment call). Custom domain and pinned name only on `prod`.
- **Type checking:** root `pnpm typecheck` runs `tsc` on `alchemy.run.ts` and `astro check` in the website. The website pins TypeScript `^6` because Astro calls its TypeScript 7 type-checking support experimental; the root uses TypeScript 7 (assistant's judgment call).

### 2026-12-06 (phase 1 spec)

- **Spec published:** https://github.com/clakr/wedding/issues/1, labelled `ready-for-agent`.
- **Test seam:** one seam, the shared domain module, tested against a local D1 with the current time passed in. The link redirect and Access are checked by hand. The assistant proposed this, and the user re-ran `/to-spec` without objecting.
- **Tickets:** #2–#10, sub-issues of #1 with native blocking, labelled `ready-for-agent`. The admin ticket was split in two at the user's request (Access first, then creating Invitations). #6 (opening a Personal link) waits for the home page theme in #3 (assistant's choice).
- **Open, listed in the spec's Further Notes:** the contact method for "use your Personal link" and "Not you?"; whether duplicate and rejected suggestions count toward a Guest's 3; what removing a Guest does to their history; data retention after the wedding.

### 2026-12-06 (phase 1 grilling, round 3)

- **Monorepo layout:** pnpm workspaces, no Turborepo or Nx. `apps/website` (public site, links, RSVP, Hashtag), `apps/admin` (a separate Worker behind Access), `packages/db` (shared schema and queries). `apps/` is read as a folder at the repo root (assistant's reading of "~/apps").
- **Live Worker:** delete the wrangler-made `wedding` Worker and let Alchemy create the new one and attach `wedding.ckt.fyi`. No adopting.
- **Alchemy state:** Cloudflare's remote state store.
- **Environments:** stage `prod` plus local `alchemy dev`. No shared preview.
- **Deploys:** from the laptop in phase 1. CI comes later.
- **RSVP form closes:** end of May 15, 2027, 11:59 pm Philippine time.
- **Guest cookie:** lasts until July 31, 2027. It is checked against D1 on every request, so cancelling a link takes effect immediately.
- **ADR:** [0001](../adr/0001-alchemy-v2-monorepo.md) records the Alchemy and monorepo choice.
- **Admin address:** `admin.wedding.ckt.fyi`, chosen over `wedding.ckt.fyi/admin` because a separate subdomain keeps admin isolated from guest pages in the browser.
- **Correction:** the assistant claimed `admin.wedding.ckt.fyi` might lack a certificate. Cloudflare's Custom Domains docs (checked 2026-12-06) say a Worker Custom Domain generates its own certificate, including for second-level subdomains. That claim is withdrawn.

### 2026-12-06 (phase 1 grilling, round 2)

- **Personal link:** a random 128-bit code stored with the Invitation in D1, not a signed token. A link like `/rsvp/<code>` or `/hashtag/<code>` swaps the code for an HttpOnly cookie and redirects to the clean path. Other actions use the cookie. Opening the link again works on a new device.
- **Public vs link-only:** the home page (names, date, countdown) is public. `/rsvp` and `/hashtag` without a valid cookie say to use the personal link, with a contact note. No name search.
- **Plus-ones:** once named, a Plus-one becomes a full Guest (own RSVP, can suggest and vote).
- **Hashtag limits:** up to 3 suggestions and 3 votes per Guest, one vote per suggestion, votes changeable. A suggestion is one word of letters and numbers, up to 30 characters, with `#` added; duplicates that differ only in case are merged. Guests see approved suggestions with vote counts. Voting stays open until the couple picks in admin; then the chosen Hashtag is shown.
- **RSVP deadline:** two months before the wedding, so May 15, 2027 (assistant's date arithmetic; exact closing time still to confirm).
- **Ceremony:** starts at 3 pm. The countdown targets 2027-07-15 15:00 Philippine time. This supersedes the "midnight until confirmed" placeholder from round 1.
- **Infrastructure:** Alchemy v2 (beta) now, replacing wrangler and `@astrojs/cloudflare`. The user accepts the beta and called this structural. The repo becomes a monorepo with the website under `apps/`. Supersedes the subagent's and assistant's recommendation to wait. See [Alchemy research](research-alchemy.md).
- **Admin login:** Cloudflare Access with a one-time code emailed to the couple. Emails stay in Cloudflare, not the repo.
- **No Turnstile** in phase 1; every action needs a valid personal-link cookie.

### 2026-12-06 (phase 1 grilling, round 1)

- **Terms:** see the root `GLOSSARY.md`. One Invitation has one link and holds named Guests. "Wedding tag" is called the **Hashtag** from now on.
- **Plus-ones:** mostly named Guests, plus Plus-one slots the couple allows one by one.
- **RSVP:** per Guest, attending yes/no plus optional dietary notes, and an optional message to the couple per Invitation. No meal choice unless the caterer asks. Guests can edit until the RSVP deadline (date still to be set by the user), and every change is logged; after the deadline the form locks.
- **Countdown:** to the ceremony start time in Philippine time (time still to be given by the user). Until then, midnight July 15, 2027.
- **Hashtag:** each Guest suggests and votes, picking their name first on shared links. Declined Guests can still take part. Suggestions are held until the couple approves them. Votes are advisory; the couple picks.
- **Admin:** a small admin page behind Cloudflare Access in phase 1. The user is considering https://alchemy.run/ for infrastructure; researched by subagent `ses_db503b5a6ffeH7mMDcnjsdsoOn`.
- **No emails or texts:** on-screen confirmation only; the couple sends links themselves.
- **Links carry an action:** each link opens one action (for example RSVP or Hashtag), but the same token can be reused from the page for other actions. Details still being worked out.

### 2026-12-06

- **"Hazel & Jonel" reference:** means the open-source hazel-and-jhonel site, not Riley & Grey.
- **Guest photo uploads:** a later phase, not phase 1.
- **Palette:** Moss & Merlot is final. See [Moss & Merlot](aesthetic-moss-and-merlot.md).
- **Japanese "Autumn" site:** the user likes the page overall, but it isn't a reference for this design. Don't draw on its lime colour or treat it as an influence.
- **Chico:** the couple's pet. Include him on the site.
- **Monogram:** the logo will be commissioned. Until then, use a simple C&K monogram.
- **Fonts:** use **Geist** as a placeholder until the user confirms the final fonts.
- **Photos:** placeholders for now.
- Still to confirm: see [open confirmations](open-confirmations.md).
- **Guest identity:** personal links, one per invitation. The user said "yes it looks like". This supersedes the 2026-12-05 "leaning, not final" entry. See [guest links](guest-links.md).
- **Photo frames:** rounded rectangles, as on PDF page 3, with an occasional circle as an accent, as on page 2.
- **Deployment next:** the user asked to deploy before starting on the design. The site runs on Cloudflare Workers at `wedding.ckt.fyi`. The first deployment was delegated to subagent session `ses_db524f4efffe5iKLEj8wINQ26e`.

### 2026-12-05 (later)

- **CMS:** confirmed. No CMS, following the plan in the entry above.
- **Wedding tag:** this means the wedding hashtag. Guests can suggest hashtags and vote on them. This is in phase 1.
- **Public vs. sensitive:** the couple's names, date, venue and story can be public in the repo. The guest list, contact details, RSVPs and link codes are sensitive and stay in the database.
- **Page visits:** the user doesn't plan to track page visits for now. See [guest links](guest-links.md).
- **Personal links (still leaning):** the user said the analysis and mitigations in [guest links](guest-links.md) "look good so far".
- **Aesthetic phase:** started with a research pass on visual inspiration (subagent session `ses_db97964f9ffevL2KpDOBLlkHyZ`). The user's partner made a mood board, which the user will share after that pass.
