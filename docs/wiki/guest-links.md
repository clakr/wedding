# Guest links (one link per invitation)

On 2026-12-05, the user said they were leaning (not final) towards giving guests a link the user creates for each invitation, covering one or more people, instead of a name lookup or password. The goal is to know who an RSVP came from. See [decisions](decisions.md).

On 2026-12-06, the user confirmed this approach ("yes it looks like"). See [decisions](decisions.md).

## Ways it can go wrong (assistant analysis, 2026-12-05)

1. **Link previews count as opens.** Chat apps (Messenger, Viber, iMessage, WhatsApp) and email scanners fetch links to build previews. "Link was opened" can therefore be logged before the guest ever taps it. Track RSVP submissions and in-page actions, not page loads.
2. **Links get forwarded.** A guest pastes the link into a family group chat, and anyone in it can view the page or RSVP as that guest. "This link was used" doesn't prove *who* used it.
3. **Shared links cause clashes.** Two people on one link can reply with different answers, and the last reply silently wins. You can't tell which member replied unless the form asks.
4. **Wrong link sent.** A copy-paste mistake sends one household's link to another. They see the wrong names and could RSVP for them.
5. **Guessable links.** If links are built from names or counting numbers (`/rsvp/juan-dela-cruz`, `/i/42`), anyone can guess other guests' pages.
6. **Leaked links.** A link can leak through a public post, a screenshot, a shared computer's history, search engines, or the address being passed on to outside sites like maps or analytics.
7. **Lost links.** Guests delete the message and ask again, so the user needs a quick way to look up and resend a link.
8. **Changes after sending.** Someone is added to or removed from an invitation, a plus-one is allowed later, or a link has to be cancelled.
9. **Repeated replies.** A guest replies "yes", later changes to "no", or replies after the deadline.

## Suggested mitigations (assistant proposal, 2026-12-05)

- Build each link from a long random code (128+ bits), stored in the database with the invitation. Never use names or counting numbers.
- Greet guests with "Hi, [names]" and add a "Not you? Message us" note, so wrong-link mistakes show up early.
- Record a reply for each person on the invitation, and keep a log of edits with timestamps instead of overwriting. Lock replies after the deadline.
- Log "opened" only from an in-page action, never from the page loading.
- Allow cancelling a link or issuing a new one for an invitation.
- Tell search engines not to index guest pages. Don't pass the address on to outside sites. Optionally, swap the code for a cookie on the first visit and redirect to a clean address.
- Cap the headcount per invitation in the database, so a forwarded link can't add extra guests.
- Accept that forwarding can't be fully prevented. The headcount cap and the per-person replies keep the damage small.
