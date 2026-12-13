# UI screenshot pass

Any change to what the admin or the website renders gets a screenshot pass before the code reviews, so the user can give feedback on every state. The decision is in `docs/wiki/decisions.md` (2026-12-13, UI screenshot pass).

## When

After the UI works and typecheck passes, before the two-axis review. Fix the feedback, then capture again only the states that changed, until the user is happy.

Before the first capture of a feature, fix the small things already known: known bugs, and anything that breaks a standing rule in `docs/wiki/decisions.md` (for example, validation errors stay under their input and every other message is a toast; hints sit under the label).

## Setup

- Run local `pnpm dev`; read the "ready at" lines for the ports. Local admin signs in as `dev@localhost`, so no Access login is needed.
- Use fictional data only. Add fictional dev Invitations for the states you need (full Invitation, cancelled link, long names). Never capture prod.
- Use the `browse` tools with `browser: "personal"`; the in-app browser can't emulate a mobile viewport.
- Light mode only.

## Viewports

| Name | Size | Density | Mobile |
|---|---|---|---|
| desktop | 1440×900 | 2 | no |
| mobile | 390×844 | 2 | yes |

Set them with `browse.emulate({ viewport: { width, height, deviceScaleFactor: 2, mobile } })`.

## States to capture

For each changed screen, every state a person can see:

- default, and empty (no rows, no search results)
- loading, and pending (a button busy while saving)
- disabled controls, with the reason they are disabled
- each validation error
- each server rejection message
- dialogs, menus and sheets open
- sorted columns, copy confirmations and other feedback
- long content: the longest allowed names and labels, many Guests, many rows

Leave out hover and focus unless our own code styles them.

Force states that local dev can't reach (server unreachable, route error screen, not found, `Unauthorized`) by intercepting or faking requests in the browser. When in-page faking can't reach a request (the admin's API client keeps its own `fetch`), a throwaway local proxy in the scratchpad may sit between the browser and the dev server and rewrite only the responses being forced. Don't change app code to reach a state, and never commit the proxy.

## Framing

One screenshot of the viewport per state. Add a full-page shot when the content runs past the screen.

## Contact sheet

Work one feature at a time (for example the Invitations list with its dialogs and form), and build one HTML page per feature in the session scratchpad. The in-app browser only opens workspace files, so serve the folder on `127.0.0.1` and open that URL.

- Each state is one row: its label, then desktop and mobile side by side.
- Labels are `<FEATURE>-<nn> <screen>: <state>`, for example `INV-07 New Invitation: label too long`, so the user can reply by label.
- Note any state you couldn't reach, and why.

Never commit the screenshots or post them to GitHub; the repo is public.

## Feedback

- Small fixes go into the current ticket. Bigger or unrelated ones become a GitHub issue, after asking the user.
- After the fixes, replace the feature's page with only the states the user gave feedback on, as they look now, under the same labels. Add any new state a fix introduces (for example a new dialog) with a new label.
- Once the user has settled the feature, delete its page and screenshots and stop the local server that served them.
