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
- **Deployment next:** the user asked to deploy before starting on the design. The site runs on Cloudflare Workers at `wedding.ckt.fyi`. The first deployment was delegated to subagent session `ses_db524f4efffe5iKLEj8wINQ26e`.

### 2026-12-05 (later)

- **CMS:** confirmed. No CMS, following the plan in the entry above.
- **Wedding tag:** this means the wedding hashtag. Guests can suggest hashtags and vote on them. This is in phase 1.
- **Public vs. sensitive:** the couple's names, date, venue and story can be public in the repo. The guest list, contact details, RSVPs and link codes are sensitive and stay in the database.
- **Page visits:** the user doesn't plan to track page visits for now. See [guest links](guest-links.md).
- **Personal links (still leaning):** the user said the analysis and mitigations in [guest links](guest-links.md) "look good so far".
- **Aesthetic phase:** started with a research pass on visual inspiration (subagent session `ses_db97964f9ffevL2KpDOBLlkHyZ`). The user's partner made a mood board, which the user will share after that pass.
