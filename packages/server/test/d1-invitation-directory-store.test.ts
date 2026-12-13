import { env } from "cloudflare:workers";
import { GuestId } from "@wedding/domain/invitation/guest";
import type { GuestChange } from "@wedding/domain/invitation/guest-change";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { CreatedInvitationRow, InvitationRow } from "@wedding/domain/invitation/invitation-directory-store";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { makeD1InvitationDirectoryStore } from "../src/d1-invitation-directory-store.ts";

const store = makeD1InvitationDirectoryStore(Effect.succeed(env.DB));

const created = (id: string, label: string, createdAt: string, guests = [label]): CreatedInvitationRow => ({
  invitationId: InvitationId.make(id),
  seq: 1,
  label,
  guests: guests.map((name, index) => ({ guestId: GuestId.make(`${id}.${index + 1}`), name })),
  link: { _tag: "Active", code: PersonalLinkCode.make(id.padEnd(22, "A")) },
  createdAt: DateTime.makeUnsafe(createdAt),
});

const listed = ({ seq: _seq, guests, ...row }: CreatedInvitationRow): InvitationRow => ({
  ...row,
  guests: guests.map((guest) => guest.name),
});

const santosId = InvitationId.make("inv-santos");
const jose = GuestId.make("inv-santos.2");
const rosa = GuestId.make("inv-santos.3");

const joined = (seq: number, guestId: GuestId, name: string, plusOne = false): GuestChange => ({
  _tag: "Joined",
  invitationId: santosId,
  seq,
  guest: { guestId, name },
  plusOne,
});
const renamed = (seq: number, guestId: GuestId, name: string): GuestChange => ({
  _tag: "Renamed",
  invitationId: santosId,
  seq,
  guestId,
  name,
});
const removed = (seq: number, guestId: GuestId): GuestChange => ({ _tag: "Removed", invitationId: santosId, seq, guestId });

describe("D1 Invitation directory", () => {
  it("lists what it was given, newest first", async () => {
    const santos = created("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    const cruz = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    const reyes = created("inv-reyes", "Ben Reyes", "2027-01-09T04:00:00Z");

    await Effect.runPromise(store.put([santos, cruz]));
    await Effect.runPromise(store.put([reyes]));

    expect(await Effect.runPromise(store.list)).toEqual([listed(cruz), listed(santos), listed(reyes)]);
  });

  it("updates an Invitation's row when it's written again, keeping when it was created and its Guests", async () => {
    const first = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([first]));

    await Effect.runPromise(store.put([created("inv-cruz", "Ana and Ben", "2027-02-01T04:00:00Z", ["Ana"])]));

    expect(await Effect.runPromise(store.list)).toEqual([{ ...listed(first), label: "Ana and Ben" }]);
  });

  it("finds an Invitation by its current code, and nothing for another code", async () => {
    const santos = created("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    const cruz = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([santos, cruz]));

    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-santos".padEnd(22, "A"))))).toEqual(
      Option.some(listed(santos)),
    );
    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("Z".repeat(22))))).toEqual(Option.none());
  });

  it("cancels a code, keeping the row in the list with no code", async () => {
    const cruz = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([cruz]));

    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));

    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-cruz".padEnd(22, "A"))))).toEqual(
      Option.none(),
    );
    expect(await Effect.runPromise(store.list)).toEqual([{ ...listed(cruz), link: { _tag: "Cancelled" } }]);
  });

  it("replaces a code, so only the new one finds the Invitation", async () => {
    const cruz = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    const newCode = PersonalLinkCode.make("N".repeat(22));
    await Effect.runPromise(store.put([cruz]));

    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));
    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Active", code: newCode }));

    expect(await Effect.runPromise(store.findByCode(newCode))).toEqual(
      Option.some({ ...listed(cruz), link: { _tag: "Active", code: newCode } }),
    );
    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-cruz".padEnd(22, "A"))))).toEqual(
      Option.none(),
    );
  });

  it("keeps several cancelled Invitations side by side", async () => {
    const santos = created("inv-santos", "The Santos family", "2027-01-10T04:00:00Z");
    const cruz = created("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([santos, cruz]));

    await Effect.runPromise(store.setLink(santos.invitationId, { _tag: "Cancelled" }));
    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));

    expect(await Effect.runPromise(store.list)).toEqual([
      { ...listed(cruz), link: { _tag: "Cancelled" } },
      { ...listed(santos), link: { _tag: "Cancelled" } },
    ]);
  });

  it("lists the current Guests after joins, renames and removals, in Guest-number order", async () => {
    const santos = created("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    await Effect.runPromise(store.put([santos]));

    await Effect.runPromise(
      store.changeGuests([joined(3, rosa, "Rosa Reyes", true), renamed(4, rosa, "Rosa Cruz"), removed(5, jose)]),
    );

    const names = ["Maria Santos", "Rosa Cruz"];
    expect(await Effect.runPromise(store.list)).toEqual([{ ...listed(santos), guests: names }]);
    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-santos".padEnd(22, "A"))))).toEqual(
      Option.some({ ...listed(santos), guests: names }),
    );
  });

  it("changes nothing when earlier writes come again, keeping the newest name and every removal", async () => {
    const santos = created("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    const changes = [joined(3, rosa, "Rosa Reyes", true), renamed(4, rosa, "Rosa Cruz"), renamed(6, rosa, "Rosa"), removed(5, jose)];
    await Effect.runPromise(store.put([santos]));
    await Effect.runPromise(store.changeGuests(changes));
    const once = await Effect.runPromise(store.list);

    await Effect.runPromise(store.put([santos]));
    await Effect.runPromise(store.changeGuests(changes));
    await Effect.runPromise(store.changeGuests([...changes].reverse()));

    expect(await Effect.runPromise(store.list)).toEqual(once);
    expect(once[0]?.guests).toEqual(["Maria Santos", "Rosa"]);
  });

  it("fails with a typed error when a stored row can't be read", async () => {
    await env.DB.prepare(
      `INSERT INTO invitation_directory (invitation_id, label, guests, code, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
      .bind("inv-bad", "A corrupt row", "[]", "AAAAAAAAAAAAAAAAAAAAAA", "not a time")
      .run();

    const error = await Effect.runPromise(Effect.flip(store.list));
    expect(error._tag).toBe("InvitationDirectoryUnavailable");
    expect(JSON.stringify(error)).not.toContain("A corrupt row");
  });
});
