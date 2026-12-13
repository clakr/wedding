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

### 2026-12-13 (UI screenshot pass)

The user asked for this workflow and accepted every recommendation in a grilling session; the how-to is in [ui-screenshots](../agents/ui-screenshots.md).

- **Screenshot pass in the ticket flow (user's rule; extends the 2026-12-10 ticket flow).** Any change to what the admin or the website renders (routes, components, styles) gets a screenshot pass after the UI works and typecheck passes, before the code reviews. The order is: build, typecheck, screenshot pass and the user's feedback (repeated until they are happy), review, `/no-comments`, commit, settle open points, `/how`, then push and deploy with the user's go-ahead.
- **What is captured:** every state a person can see, at desktop 1440×900 and mobile 390×844 (2× density), light mode only, from local `pnpm dev` with fictional data. States local dev can't reach (server unreachable, error and not-found screens, `Unauthorized`) are forced by request interception in the browser, never by changing app code.
- **How it is shown:** a labelled HTML contact sheet in the scratchpad, opened in the in-app browser; never committed or posted to GitHub. A Sonnet subagent captures with the `personal` browse profile; the assistant checks the sheet before presenting it.
- **Feedback:** small fixes go into the ticket; bigger or unrelated ones become a GitHub issue after asking the user.
- **Per feature, not one pass (user's rule, after the first pass).** Passes and their feedback go one feature at a time, one page per feature. After the fixes, the feature's page shows only the states the user gave feedback on, as they look now. The user started with the Invitations list (INV).
- **First pass (superseded by the line above for how feedback is gathered):** the whole admin except the app shell (sidebar and user menu), which the user left out. Its feedback was to become one new issue, "Admin UI feedback"; the user then chose to fix it in the same session instead, without an issue.
- **Clean-up:** once a feature is settled, its screenshot page is deleted and the local server stopped (user's rule).
- **Messages: validation in the form, everything else a toast (user's rule, from the GST feedback; supersedes the INV call that Edit Guests keeps inline errors).** Validation errors stay under their input. Server failures, rejections and other feedback are toasts, in every admin screen.
- **Small fixes before the screenshots (user's rule).** Before capturing a feature, fix what is already known or breaks a standing rule (toasts, hint placement, known bugs), so the pass shows the fixed screens.
- **GST feedback (user's picks, from options the assistant put to them):**
  - Load failures are shadcn Empty screens, not toasts: "Invitation not found" links back to the list, anything else offers "Try again". The Invitations list's load failure (ERR-02) uses the same pattern. `Unauthorized` can't be told apart yet, so it shows the generic screen.
  - The capacity line moves into an always-shown table footer: "1–10 of 14 · 6 places left", or "2 people · 18 places left" on one page, and "Full" in destructive text when full. The page buttons show only when there is more than one page. (This replaced a "<people> / 20 places" badge beside the title, which the user first picked and then dropped.) The "full" and "keeps at least one Guest" notes become tooltips on the disabled buttons.
  - The Guests table pages at 10 rows, page in the URL, after reui's `c-pagination-12` without the rows-per-page select: range on the left, first/previous/next/last icons on the right.
  - The Plus-one and "Not named yet" badges sit right after the name.
  - Judgment calls the user accepted: the empty-state wording; page changes replace the URL instead of adding history, and an out-of-range page goes to the last page; disabled buttons with tooltips use a small admin wrapper (`blocked-button.tsx`, `aria-disabled`); unusable pagination ends stay visible but disabled; the fictional "Fulton full house" dev Invitation.
- **Pagination where lists grow (user's rule, after GST).** The Invitations list (INV), the RSVPs list (RSV) and RSVP history (HIS) get pagination in the same footer pattern as Edit Guests. The index pages (INV, RSV) add a rows-per-page select, kept in the URL. INV gets it during the RSV pass. Assistant's calls the user accepted: options 10/20/50 with 20 as the default; HIS has no select and pages at 10, like Edit Guests. *Superseded for HIS (HIS pass, below): no pagination there.*
- **RSVP history is a timeline, not paged (user's rule, HIS pass).** HIS drops pagination and renders its entries as a timeline, after ReUI's Timeline (reui.io/components/timeline). RSVP submissions and messages share one newest-first list (assistant's call; the user didn't object). An empty history uses the shadcn Empty component. HIS-05 (not found), HIS-06 (unreachable) and HIS-07 (Unauthorized) are approved.
- **RSVP history opens in a Sheet over the RSVPs list (user's rule, HIS pass).** It keeps its URL `/rsvps/<id>`; the full page left too much empty space. Inside an RSVP entry, Guests are grouped under Attending and Declined. The timeline marker icon tells an RSVP from a message. Text sizes stay consistent ("font-size consistency", user's words).
- **HIS settled (user's word),** once the shared empty states are settled.
- **Empty states follow HIS-03 (user's rule, HIS pass).** Every empty state in the admin uses the shadcn Empty like HIS-03 (icon, title, description), filling the available space where it can. Shared as `components/empty-state.tsx`; `load-failure.tsx` builds on it.
- **Load failures have no border (user's rule, HIS pass).** Every `LoadFailure` screen, the sheet's included (assistant's reading of "ERR-**"; the user accepted it), drops the dashed border. Empty states keep it.
- **Empty-state wording (HIS pass).** An empty RSVPs list reads "No RSVPs yet" (user's choice). A search with no results keeps the search box and shows "No matches" with a "Clear search" action (assistant's call; the user accepted the captures).
- **Empty states and load failures settled (user's word).**
- **ERR pass (settled, user's "LGTM").** An unknown admin address goes to a catch-all route (`routes/$.tsx`), so the root loader still runs and the shell keeps its data. It shows "Page not found" ("This address doesn't exist in the admin.", "See the Invitations"). A root failure shows "Something went wrong" with "Try again", and never the raw error text. Both build on `LoadFailure`, borderless and full-height, inside the app shell. Their breadcrumbs read "Page not found" and "Error". The wording was the assistant's suggestion, and the user accepted the captures.
- **No pagination on an empty list (user's rule, RSV pass).** When a list has no rows, its footer (rows-per-page select, range, page steps) is left out. This applies to every list, including those from earlier passes. A search with no results hides it too (assistant's call; the user accepted the captures).
- **Forcing states through a local proxy (user's OK, RSV pass).** When in-page request faking can't reach the admin's API client, a throwaway scratchpad proxy may rewrite the forced responses. Recorded in `docs/agents/ui-screenshots.md`.
- **Pagination steps use the router's `Link` (user's rule, RSV pass).** Plain anchors opt out of the router's features. ui-sdk's `href` is dropped before it reaches `Link`, because `Link` treats a passed `href` as the destination and a relative `?page=n` resolves to `/`. Each step passes `to="."` and a `search` function that only changes `page`.
- **RSV settled (user's word).** This includes the INV pagination follow-up (INV-34 to INV-41).
- **GST settled (user's word).** Committed as `dd4507c`.
- **`/how` is for domain tickets only (user's rule; narrows the 2026-12-10 ticket flow).** UI-only work such as these screenshot passes skips it. INV had no `/how`.
- **INV feedback (user's picks, from options the assistant put to them):**
  - Failure, copy and "may take a moment" messages (INV-13, 16, 17, 21, 22, 30, 31, 32) become ui-sdk toasts in place of inline text. The New Invitation sheet stays open when creating fails.
  - A cancelled link shows as a destructive badge with a link-off icon, not plain text (INV-18).
  - In every admin form, hints sit under the label and errors under the input (INV-23).
  - Guests in the New Invitation form: one name input; saved Guests show as chips below it (like Shopify's tags), each with Edit and Delete, both opening a dialog (INV-26, after ui-sdk's Combobox "Multiple" example).
  - Long labels and Guest names are cut off with "…" and a tooltip; on mobile the table still scrolls sideways (INV-02).
  - Breadcrumbs beside the sidebar button on every admin page, after shadcn's sidebar-01 header; mobile shows only the last part.
  - The assistant's report that the row menu ran off the screen on mobile (INV-10) was wrong; it was the table scrolling sideways.
  - After the first fixes: the "← All Invitations" link on Edit Guests is removed (breadcrumbs replace it; on mobile the way back is the sidebar or the browser). Guest chips use the theme's mira `ComboboxChip` look (small radius, muted background, no border), not the pill the assistant first built from the Shopify reference.
  - Judgment calls the user accepted: the label crumb on Edit Guests links to the list filtered by that label; `?created=true` is gone, replaced by a toast; the "already created" toast keeps a "See the Invitations" action; only cancel and reissue failures became toasts (Edit Guests keeps inline errors); the header is h-16 as in sidebar-01; a Guest name typed but not added is ignored on create; the search inputs keep no hint.
  - A suspected ui-sdk tooltip bug turned out to be by design (a role-less `<span>` isn't named by its text); nothing was filed. The app uses `type="label"`, as ui-sdk's truncation example does.
  - Open for the Edit Guests pass: in its Rename and Add dialogs, the first Cancel click after a validation error is lost, because the error clears on blur and the buttons move. The New Invitation Edit dialog was fixed by not validating on blur.

### 2026-12-13 (#8 Plus-one slots and editing Guests)

- **#8 deployed and closed (user's go-ahead).** The deploy applied migration 0004; no backfill was needed. Production checks on the fictional test Invitation, all passing:
  - The Invitations list and `/rsvp` show its 3 Guests from the new Guest rows. A valid post saved, so the Invitation stored before #8 still loads.
  - A post without the `shown` field gets 409 "The Guests on your Invitation changed".
  - Admin allowed a slot. The form named it, and it became Guest `.4` with an editable name.
  - After the plus-one was renamed in admin, posting the old page got 409, and the form came back with the new name.
  - Removing the plus-one dropped it from the headcounts, and history shows it as "(removed)". The "Open Plus-one slots" card showed 1 after another slot was allowed.
  - Withdrawing that slot left the test Invitation with 3 Guests and no slots. It keeps a "Prod check for #8" message and the new RSVPs.
  - The admin Access session had expired; the user signed in again.

Process:
- **`/how` only once the ticket is settled (user's rule; supersedes the timing in the 2026-12-10 ticket flow).** The order is: build, review, `/no-comments`, commit, settle every open point with the user, then `/how`, then push and deploy with the user's go-ahead. The assistant ran `/how` for #7 and #8 while points were still open, and asked whether the session was settled only after it.

The user picked each of these from options the assistant put to them before work started:
- **Slots belong to the Invitation,** as the glossary says. The form shows them as "Plus-one", and anyone on the link can name one. They aren't tied to a Guest.
- **Removing a Guest (the ticket's default, now confirmed):** the Guest leaves the Invitation, the headcounts and the form, and their past RSVPs stay in admin history. Their Votes will be deleted once Votes exist (#9/#10).
- **A named plus-one can't be emptied:** it's a full Guest. The Guest can rename it until the deadline but can't clear the name; to drop out, they answer "Can't attend". Only the couple removes Guests.
- **The couple can withdraw an open slot.** Removing a named plus-one removes the Guest and uses up its slot; the couple adds a new slot to allow another.
- **Cap:** Guests plus open slots are at most 20.
- **Headcounts:** attending, declined and no RSVP yet count only Guests. A separate card shows open Plus-one slots.
- **Admin:** a new `/invitations/$invitationId` page, opened from the Invitations table's row actions. It lists Guests and slots with the controls to edit them; removals ask for confirmation.

Judgment calls by the assistant and subagent, accepted by the user after the `/how`:
- Removing an Invitation's last Guest is refused (`LastGuestOnInvitation`, 409).
- Guests name and rename plus-ones through `SubmitRsvp`, so the deadline applies and the history keeps it. A new name needs an answer. More names than open slots is refused with `RsvpGuestsMismatch` (409).
- New rejections: `InvitationFull` (409), `NoOpenPlusOneSlot` (409) and `GuestNotFound` (404).
- The admin Invitation page reads the Invitation itself (`InvitationDetails`), not D1, so it's current right after each edit.

Build notes:
- **State stored before #8** gets its next Guest number when it's decoded, from its highest Guest id. After that the number is stored and only goes up. Durable Objects store the Invitation as a snapshot, not as replayed events.
- **Migration 0004** only adds tables and columns, so the server still on the old code keeps working until the deploy reaches it. The old `invitation_directory.guests` column is still written but no longer read; a later migration can drop it once 0004 is in prod.
- **Stale RSVP forms (user's choice; the problems surfaced in the `/how`):** the form records the Guests, plus-one names and open slots it showed. If those changed before it's posted, it's refused with "The Guests on your Invitation changed. Please answer again" (409) and nothing is sent. A plus-one rename is sent only when the Guest changed the name, so an old page can't undo the couple's rename. The website now has Vitest tests for the form, in a module that doesn't depend on Cloudflare. A page loaded before the deploy will get this 409 once.
- **Lesson:** even editing a comment in an applied migration changes its checksum, and Alchemy then refuses to deploy (`RewrittenMigrationHistoryError`). This happened in dev only, after `/no-comments` trimmed 0004, and the documented dev reset fixed it.

### 2026-12-11 (#7 RSVP)

- **#7 deployed and closed (user's go-ahead after the `/how`).** The deploy applied migration 0003 and backfilled the RSVP book from existing Invitations. Production checks on the fictional test Invitation, all passing:
  - Before any RSVP, admin showed its 3 Guests as "No RSVP yet", so the backfill worked.
  - `/rsvp` shows the deadline and keeps the guest headers (`private, no-store`, `no-referrer`, `noindex`).
  - A cross-site post gets 403; a missing answer gets 400 with an error per Guest.
  - A valid post gets 303 with the one-time `rsvp-saved` cookie. The next page shows the confirmation, the trimmed notes and the message; a reload doesn't show the confirmation again. Notes typed for the Guest answering no were dropped.
  - Admin shows 2 attending, 1 declined, 0 no RSVP yet, and the history page shows the submission and the message.
  - Not checked in prod: the locked page after the deadline (covered by the domain stories).
  - The test Invitation keeps this RSVP and a "Prod check for #7" message.

- **RSVP deadline instant (user's choice):** RSVPs are accepted through all of May 15, 2027 and refused from 2027-05-16 00:00 PHT. This follows the user's earlier "end of May 15, 11:59 pm" over the ticket's literal 23:59:59. The page still shows "May 15, 2027 at 11:59 PM". The domain enforces it, not only the form.
- **Storage (user's choice):** RSVP and message events are recorded on the Invitation aggregate without changing its state schema. Reads come from a new D1 projection, the RSVP book (migration 0003), so D1 now holds the Invitation directory and the RSVP book. Durable Objects stay the source of truth.
- **Form rules (user's):** every Guest on the Invitation is answered in every submission. Dietary notes are at most 200 characters per Guest and the message at most 1000, both trimmed; empty means none. The message box starts empty, with messages already sent listed above it.
- **Confirmation (user's choice):** a one-time `rsvp-saved` cookie after the form post, not a `?saved` URL flag.
- **Wording (user's choice):** "No RSVP yet" and "Last RSVP" instead of "reply", following the glossary.
- **Admin (user's choice):** a sidebar RSVPs page with headcounts (attending, declined, no RSVP yet, counted per Guest) and a table per Guest, linking to each Invitation's history of submissions and messages.
- **Judgment calls the user accepted:**
  - A wrong, cancelled or reissued code is refused as `PersonalLinkNotFound`.
  - A double submit records a duplicate entry, which is harmless.
  - Admin history shows newest first; the guest page lists sent messages oldest first.
  - New rejection `RsvpDeadlinePassed` (409).
- **Dietary notes on a "no" (user's choice, after the `/how`):** the form hides the notes field for a Guest answering no, and the website and the domain both discard notes for a no. They never reach admin, by design.
- **Headcounts include Invitations whose link is cancelled (assistant's suggestion; the user settled the session with it):** cancelling a link doesn't remove the Invitation, so its Guests still count.
- **`RsvpGuestsMismatch` is 409 (user's choice):** it only happens when the Invitation's Guests changed since the page loaded, a conflict with current state. The domain and the website now agree; the subagent had the website answer 409 while the domain declared 400, and this wasn't put to the user until the `/how`.
  - "Message to the couple" in the glossary now says each submission may add one.
- **"Latest answer wins" lives only in the domain (user's choice):** both stores use `currentRsvps`. Migration 0003 was edited before it reached prod, to drop an index meant for doing this in SQL, so future work doesn't build on it. The dev D1 was reset for this.

### 2026-12-11 (#6 shipped, palette, scripts)

- **Route-level key check (user's choice):** the server also checks the admin-only key on `/api/*` itself and answers a real 401 without it, so an admin command that forgets `middleware: [CoupleAccess]` is still covered. The middleware stays as a second layer.
- **#6 deployed and closed (user's go-ahead).** Production checks on the fictional test Invitation, all passing:
  - The admin list loads, so the server key works in production.
  - The link answers 303 to `/rsvp` and sets the `invitation` cookie; `/rsvp` greets the Guests.
  - After Cancel: the old link returns 404, and the old cookie on `/rsvp` is cleared and the page asks for a Personal link.
  - After Reissue: the new link works, and the old one still returns 404.
  - Without the cookie, `/rsvp` returns 200 with the "use your Personal link" note. The test Invitation keeps its reissued, active link.
- **Palette (user's):** only moss and merlot are relevant; every other colour from the PDF is removed. Page backgrounds need the user's direction at #11. See [Moss & Merlot](aesthetic-moss-and-merlot.md).
- **Scripts (user's):** `pnpm plan` and `pnpm run deploy`, both for prod. See [deployment](deployment.md).

### 2026-12-10 (ticket flow and #6)

- **Ticket flow (user's rules, first written down here):** TDD at the agreed seam, then typecheck, then the two-axis code review (Standards and Spec), then a `/no-comments` pass (Comment Sicko) on the ticket's diff, then commit. Deploying and closing a ticket need the user's go-ahead.
- **The ticket ends with a `/how` walkthrough, not a summary (user's request; timing superseded on 2026-12-13, see the #8 entry).** After implementing, an explore subagent writes an architectural explanation of what the ticket built, and the assistant presents it.
- **#6 choices (user's):** the website reaches the server through its own `SERVER` binding and a Guest Api on `/guest/*`, reading the D1 directory. Cancel and Reissue sit in the admin row menu, each behind a confirmation dialog, and Reissue is allowed at any time. "Not you?" is a note with the contact placeholder plus a button that forgets the device.
- **#6 choices (assistant's judgment calls):**
  - A bad code on `/rsvp/<code>` leaves an existing cookie alone, because it says nothing about the cookie. A dead cookie on `/rsvp` is cleared.
  - When D1 is down, guest pages return 503 and keep the cookie.
  - Cancelling an already-cancelled link is a no-op.
- **Cancelled link shape (user's choice):** the directory row and the admin use `Active { code } | Cancelled`. The Invitation aggregate keeps `code: null`, because its snapshots are persisted with that schema and changing it would need a migration of stored state.
- **Server hardening (user approved; mechanism is the assistant's call):** #6 made the website a second caller of the server, and the server trusted the couple header from anyone. The server now requires an admin-only secret on `/api/*`. The assistant missed this when #6 added the binding. From now on, the server's trust rule is rechecked whenever a new caller is added.

### 2026-12-10 (functionality first)

- **Functionality comes first, aesthetics later (user's choice).** This supersedes the 2026-12-05 "aesthetic phase comes before picking features" for phase 1. Pages are built unstyled until #11.
- **A second #11 round was rejected (user's choice).** It had three home page layouts on a website-only Moss & Merlot theme. Everything was reverted and nothing was committed.
- **#11 moves to the end of phase 1.** Nothing waits on it now, so #12 and #6 no longer list it as a blocker. When #11 is picked up, it restyles every page built before it, and the couple's direction comes first.
- **No design skills installed for now (user's choice).** frontend-design, design-taste-frontend, impeccable and web-design-guidelines were tried and removed. Impeccable's engine turns telemetry on by default (`~/.impeccable/config.json`). The assistant set it to `false` (judgment call).
- **#12 deployed and closed.** The home page shows the names, date, venue and an unstyled countdown. It says "today" from 00:00 PHT on July 15 and "Just married" from 15:00 PHT (assistant's wording, apart from "Just married", which the ticket gave).

### 2026-12-09 (admin Invitations table)

- **The Invitations list is a TanStack Table v9 (user's request).** Search and sorting run in the browser through the table, and their state lives in the URL (`q`, `sort`; defaults left out). Columns are Label, Guests, Created and a row menu (assistant's proposal, accepted by the user). The default sort is newest first, and there's no pagination.
- **Links are copied, not shown (user's request):** the row menu has "Copy RSVP link" and "Copy Hashtag link". If the clipboard fails, a prompt shows the link (assistant's judgment call).
- **New Invitation is a sheet (user's request),** opened at `/?new=true`, with Create and Cancel stacked in the footer. The `/invitations/new` page is gone.
- **The content is full width (user's request).**
- **No Label rename or Invitation delete for now (user's choice).** Editing Guests stays in #8, and cancelling or reissuing a link stays in #6.
- **#5 deployed and closed.** The fictional test Invitation made while checking production stays there until a delete exists (user's choice). Removing it properly needs a `Domain.Rewrite`, because deleting only its D1 row would leave the events and the link.

### 2026-12-09 (admin app shell)

- **The admin uses an app shell with a sidebar (user's request),** after shadcn's `sidebar-07` block: the sidebar collapses to icons and has a rail. There's no sidebar header (user's choice). The footer has a menu with the signed-in email and Log out (user's choice). That block isn't published for the `ui-sdk-mira` style, so it was rebuilt from the `sidebar`, `dropdown-menu` and `avatar` components.
- **Log out goes to `/cdn-cgi/access/logout`,** Access's own logout URL. It ends the Access session for every app, not just the admin. It does nothing in dev, where there's no Access.
- **The sidebar shows the email only:** the Access token has no display name, so the avatar shows the email's first letter (assistant's judgment call).
- **`@ui-sdk/core/web.css` was removed from `globals.css`** (assistant's judgment call). It was left over from the ui-sdk setup before shadcn, and shadcn's `ui-sdk-mira` style doesn't include it. Its default dialog and link rules centred the mobile sidebar sheet and underlined the menu links. The `color-scheme` rule that worked around it went with it.

### 2026-12-07 (ticket #5 follow-ups, from the gotchas of `b1e06b9e7867`)

- **Creating an Invitation is idempotent (user's request):** the form makes the Invitation id and Personal link code once, and sends a `commandId` that changes only when the details change (user's choice). Resending the same details returns the first receipt. Sending edited details after a create that went through gets `InvitationAlreadyExists`, shown as "already created with the earlier details". Alchemy beta.88 doesn't reject a reused `commandId` with different input for decision commands, which is why the id changes with the details.
- **Label and Guest names are trimmed, not rejected (user's request):** the command input trims before the rules apply. Events, state and the directory row keep the strict check.
- **Read after create (user's choice):** after the command, the admin waits for the Invitations query with the command's receipt, so a created Invitation is in D1 for every tab and device. This replaces the per-tab `lastWrite`. `consistency: "strong"` was tried first, but in beta.88 it waits only for Views, not Projections. If the wait fails, the list says the Invitation may take a moment to appear.
- **D1 failures are typed:** the directory store fails with `InvitationDirectoryUnavailable`, the Invitations query declares it, and the admin list shows "Couldn't load the Invitations" with Try again. The projection turns a failed write into a defect, so Alchemy logs it and retries every 10 seconds (assistant's judgment call, over an uncapped retry inside the handler).
- **Guest ids must never be reused:** added to #8 as an acceptance criterion (user's choice).

### 2026-12-07 (TanStack Intent)

- **Package skills come from TanStack Intent (user's choice).** `@tanstack/intent` is a root dev dependency. Agents load skills from installed packages, so each skill matches the pinned version. The hand-installed `alchemy-domain` and `ui-sdk` copies were deleted, because they had already drifted from the installed versions. `effect-ts`, `shadcn` and `migrate-radix-to-base` stay hand-installed, because no installed package ships them.
- **`intent.skills` lists only the packages this project uses (user's choice):** `@alchemy.run/domain`, `@ui-sdk/core`, and TanStack Router and Start, including their core packages (`router-core`, `router-plugin`, `start-client-core`, `start-server-core`), which hold most of the guides. The core packages count as "used" by the assistant's judgment call. Excluded: `dotenv`, `get-tsconfig`, `@tanstack/devtools-event-client` and `@tanstack/virtual-file-routes`.

### 2026-12-07 (ticket #5, Invitations and the domain layer)

- **Domain layer:** `@alchemy.run/domain` instead of a plain module over D1 (user's choice: "we're using Alchemy anyway"). Recorded in [ADR 0002](../adr/0002-alchemy-domain-model.md). This supersedes "Test seam: the shared domain module against local D1" and "#5: one D1 bound to both apps".
  - The model is in `packages/domain`. A separate server Worker in `packages/server` hosts it, has no URL of its own, and is reached only over the admin's service binding (user's choice over hosting it in the admin Worker).
  - Durable Objects hold the events. D1 holds only the Invitation directory projection that the admin's Invitations query reads, and only the server binds D1 (user's choice).
  - Guest names are recorded in events (user's choice). Erasing after the wedding means a rewrite or deleting instances.
  - Tests: in-memory stories for the model, plus one test of the D1 directory store against local D1 (user's choice). The Workers test pool is now `@cloudflare/vitest-plugin`; `@cloudflare/vitest-pool-workers` is deprecated.
  - A Personal link code is generated by the caller (the admin) and passed into the command, because `decide` may not use randomness. Uniqueness comes from a `PersonalLink` aggregate keyed by the code, which every creation reads.
  - Guest ids are `<invitationId>.<n>` (assistant's judgment call). Limits are 100 characters for a label, 80 per name and 20 Guests per Invitation (assistant's proposal, confirmed by the user).
  - The prod D1 database is named `wedding`, with its primary copy in Asia Pacific (`primaryLocationHint: "apac"`, which can't change later). Both were the assistant's proposal, confirmed by the user.
  - The admin list shows the newest Invitation first, and its search ignores accents (assistant's judgment calls).
- **Server trust (assistant's proposal, confirmed by the user):** the server trusts the couple's email that the admin Worker puts in a header it always overwrites, after verifying the Access token. It doesn't verify the token again. This replaced code adapted from Mini Nova, a work project, which the user asked to rewrite from official docs. Alchemy's `ctx.access` can't be used, because the server has no hostname that Access fronts.
- **Mini Nova isn't a reference** for this repo's code (user's rule): it's a work project and this repo is public. Use official docs.
- **Shared setup moved up (user's choice):**
  - `packages/ui` holds the shadcn ui-sdk components and the theme from `d21caacdc723`, and both apps use it.
  - A pnpm catalog sets the shared versions (Effect and Alchemy must move together). `tsconfig.base.json` holds the shared compiler options, and `pnpm test` at the root runs every package's tests.
  - The website stays on TypeScript 6 and the root on 7, as before.
- **Theme fix (superseded 2026-12-09, when `web.css` was removed):** `web.css` sets `color-scheme: light dark`, which made ui-sdk parts render with dark-mode text on the light theme in a dark-mode OS. An unlayered `color-scheme` rule in `globals.css` now ties them to the app's theme.
- **Admin forms use TanStack Form (user's choice),** validated with the domain's own schemas through Effect's Standard Schema support.
- **Agent skills (partly superseded the same day, see TanStack Intent below):** `effect-ts` (its "install latest" step skipped, to keep Effect on the version Alchemy pins) and `alchemy-domain` were installed. `AGENTS.md` points to Effect's bundled guide and Alchemy's `llms.txt`.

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
- **Test seam (superseded 2026-12-07 by stories plus a D1 store test, see ticket #5 above):** one seam, the shared domain module, tested against a local D1 with the current time passed in. The link redirect and Access are checked by hand. The assistant proposed this, and the user re-ran `/to-spec` without objecting.
- **Tickets:** #2–#10, sub-issues of #1 with native blocking, labelled `ready-for-agent`. The admin ticket was split in two at the user's request (Access first, then creating Invitations). #6 (opening a Personal link) waits for the home page theme in #3 (assistant's choice).
- **Open, listed in the spec's Further Notes:** the contact method for "use your Personal link" and "Not you?"; whether duplicate and rejected suggestions count toward a Guest's 3; what removing a Guest does to their history; data retention after the wedding.

### 2026-12-06 (phase 1 grilling, round 3)

- **Monorepo layout:** pnpm workspaces, no Turborepo or Nx. `apps/website` (public site, links, RSVP, Hashtag), `apps/admin` (a separate Worker behind Access), `packages/db` (shared schema and queries; superseded 2026-12-07 by `packages/domain` and `packages/server`, see [ADR 0002](../adr/0002-alchemy-domain-model.md)). `apps/` is read as a folder at the repo root (assistant's reading of "~/apps").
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
