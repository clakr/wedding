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
