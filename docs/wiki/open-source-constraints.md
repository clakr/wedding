# Open-source constraints

On 2026-12-05, the user said the wedding site repo will be open-sourced. Working implications, not yet confirmed by the user:

- Everything committed is public, including this wiki. Guest lists, RSVP responses, addresses and phone numbers must stay out of the repo.
- Secrets such as API keys, admin passwords and invite-code lists belong in environment variables or an external store, never in code.
- Access control such as invite codes, password protection or RSVP lookup can't rely on values written into the code. It needs a server-side check against data outside the repo.
- Open question: whether couple-specific content (names, date, venue, story) lives in the repo or is kept out, for example in a CMS or a private content file.

- On 2026-12-05, the user answered: only sensitive information stays out of the repo; if that isn't possible, the repo goes private. See [decisions](decisions.md).

Related: [planning process](planning-process.md).
