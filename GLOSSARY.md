# Wedding site

The website for Clark & Kim's wedding: public details, plus the actions guests take through their personal link.

## Guests

**Couple**:
Clark and Kim, who send the Invitations and run the admin.
_Avoid_: admin, staff, owner

**Invitation**:
One invitation sent by the couple, covering one or more Guests and identified by a single personal link.
_Avoid_: household, party, group, invite code

**Personal link**:
The private web address the couple sends for one Invitation; opening it lets that Invitation's Guests RSVP and take part in the Hashtag.
_Avoid_: signed link, token, invite code, magic link

**Cancel** (a Personal link):
What the couple does so an Invitation's Personal link opens nothing, even on devices that already opened it. The Invitation stays; it has no link until it is reissued.
_Avoid_: revoke, disable, delete link

**Reissue** (a Personal link):
What the couple does to give an Invitation a new Personal link, cancelled or not. Every older link stops working, at the latest by the time admin shows the change, and codes are never used again.
_Avoid_: regenerate, reset, rotate

**Invitation cookie**:
What a device keeps after opening a Personal link, so `/rsvp` and `/hashtag` know the Invitation without the code in the address. It holds the current code and is checked on every request, so a cancelled or reissued link stops working on that device too.
_Avoid_: session, login, token

**Guest**:
A named person on an Invitation, including a named plus-one. Only the couple removes Guests.
_Avoid_: attendee, invitee, user

**Plus-one slot**:
An unnamed place on an Invitation that the couple allows one at a time. Any of its Guests can name the person when submitting their RSVP, until the RSVP deadline; the named plus-one is then a Guest, and the slot is used up.
_Avoid_: companion, +1 guest

## Replies

**RSVP**:
A Guest's answer on whether they will attend, with optional dietary notes.
_Avoid_: response, reply, confirmation

**RSVP deadline**:
The date after which RSVPs can no longer be changed.
_Avoid_: cutoff

**Message to the couple**:
An optional note an Invitation's Guests send alongside their RSVPs. Each submission may add one; earlier ones are kept.
_Avoid_: comment, guestbook entry

## Hashtag

**Hashtag**:
The couple's wedding hashtag, chosen with input from Guests.
_Avoid_: wedding tag, tag

**Hashtag suggestion**:
A Hashtag proposed by a Guest, shown to others only after the couple approves it.
_Avoid_: entry, submission

**Vote**:
A Guest's support for an approved Hashtag suggestion. Votes are advisory; the couple picks the Hashtag.
_Avoid_: like, upvote
