# Research: CMS options for Astro

Source: research subagent report, session `ses_db9a69307ffeeA9Dhineu5Ah9V`, 2026-12-05. Facts were checked on the web on that date, and the full comparison table is in that report. Background: the user asked whether personal content should live in a CMS outside the public repo. See [open-source constraints](open-source-constraints.md).

## Findings (2026-12-05)

- **Sanity:** official `@sanity/astro` integration (v4.1.2, 2026-12-03) with a content-layer loader and visual editing. The free plan has 20 seats, 10k documents and unlimited locales, but **datasets are public**, so it suits only content that's public on the site anyway. https://www.sanity.io/pricing
- **Storyblok:** best click-on-page visual editor and a full Astro guide. The official content loader was archived; a community package replaces it. The free plan has only 1–2 seats. https://www.storyblok.com/pricing
- **Hygraph, Contentful, Prismic:** workable. Prismic's free plan has 1 user. Contentful and Hygraph have expensive next plans.
- **Pages CMS:** MIT, free, git-based. Works with a **separate private content repo**, and editors see simple forms. No visual preview, media stored in git, and the build needs a token to pull the private repo. https://pagescms.org/docs/
- **TinaCMS:** officially supports a separate content repo; free plan has 2 users. Visual editing in Astro is rougher than in Next.js.
- **Keystatic:** full Astro guide and can read from another repo, but it's pre-1.0 and needs a server route.
- **Decap:** needs an OAuth server; dated UI.
- **Directus / Payload:** Postgres-backed, so they could also hold RSVP data, but self-hosting is too much ops for a one-off site.
- Recommendation from the report: **Sanity** first, **Pages CMS with a private content repo** second. Keep RSVPs and guest data in a separate database such as Supabase either way.

## Decisions

- None yet as of 2026-12-05. The user hasn't chosen a CMS or decided whether to use one at all.
- Later on 2026-12-05, the user confirmed **no CMS**. See [decisions](decisions.md).
