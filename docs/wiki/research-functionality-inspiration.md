# Research: functionality inspiration

Source: research subagent report, session `ses_db9a95b5effeMasETtXA4jNIat`, 2026-12-05. Claims below are as of that date. The full feature matrix is in that report.

## Sites checked (2026-12-05)

Platforms:
- A. Zola couple site: https://www.zola.com/wedding/grantandsam2024. Name-lookup RSVP for the whole party, detailed travel page, FAQ, registry with cash funds and "still needs N".
- B. Joy sample: https://withjoy.com/amyplusdave. Marketing claims each guest sees only their own events, plus-one limits, shuttle and ride buttons, guest photo slideshow (needs their app).
- C. Riley & Grey (marketing only): https://rileygrey.com/wedding-websites. Per-guest visibility, translation, countdown, pronouns.

Open source:
- D. https://github.com/rampatra/wedding-website. Static site with a Google Sheets RSVP. **Example of what not to do:** the invite code is checked in the browser and published in the README.
- E. https://github.com/smileyface12349/wedding-website. Blazor app with a database. Per-household login, one timeline combining travel and stays, lift-sharing, seating planner, item-claim registry.
- F. https://github.com/manuelbrgr/wedding-rsvp. Gatsby front end with AWS Lambda and DynamoDB, three languages, contact form.
- G. https://github.com/Soccerbeats/weddingwebsite. Next.js with Postgres. RSVP lookup that ignores accents, each person answers for themselves, admin seating export.
- H. https://github.com/hankerism/hazel-and-jhonel. Next.js with Supabase. Database access rules let anonymous visitors only add RSVPs; two-step reply card; .ics download; confirmation emails. **Closest model for a public repo.**
- I. https://github.com/HendrikMS/wedding-website-template. Next.js with Supabase. Site password in an environment variable. Commits bank details in config, which is a warning.

## Findings (2026-12-05)

- Core features on almost every site: schedule, RSVP, travel and hotels, FAQ, registry link, story and wedding party.
- Common extras: name lookup with a household RSVP, meal and plus-one rules, invite codes, password protection, add-to-calendar, countdown, map and ride links, multiple languages, confirmation emails.
- Standout ideas: each guest sees only their own events, a timeline that combines travel and stays, lift-sharing, item-claim registry, guest photo slideshow, seating lookup.
- Public-repo pattern: public content goes in the static build. Guest list, codes, RSVPs, private events and bank details go in a hosted database with access rules. Keys go in environment variables. See [open-source constraints](open-source-constraints.md).
