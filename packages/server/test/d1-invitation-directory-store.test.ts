import { env } from "cloudflare:workers";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { InvitationRow } from "@wedding/domain/invitation/invitation-directory-store";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { makeD1InvitationDirectoryStore } from "../src/d1-invitation-directory-store.ts";

const store = makeD1InvitationDirectoryStore(Effect.succeed(env.DB));

const row = (id: string, label: string, createdAt: string, guests = [label]): InvitationRow => ({
  invitationId: InvitationId.make(id),
  label,
  guests,
  link: { _tag: "Active", code: PersonalLinkCode.make(id.padEnd(22, "A")) },
  createdAt: DateTime.makeUnsafe(createdAt),
});

describe("D1 Invitation directory", () => {
  it("lists what it was given, newest first", async () => {
    const santos = row("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    const cruz = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    const reyes = row("inv-reyes", "Ben Reyes", "2027-01-09T04:00:00Z");

    await Effect.runPromise(store.put([santos, cruz]));
    await Effect.runPromise(store.put([reyes]));

    expect(await Effect.runPromise(store.list)).toEqual([cruz, santos, reyes]);
  });

  it("updates an Invitation's row when it's written again, keeping when it was created", async () => {
    const created = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([created]));

    await Effect.runPromise(
      store.put([row("inv-cruz", "Ana and Ben", "2027-02-01T04:00:00Z", ["Ana Cruz", "Ben Reyes"])]),
    );

    expect(await Effect.runPromise(store.list)).toEqual([
      { ...created, label: "Ana and Ben", guests: ["Ana Cruz", "Ben Reyes"] },
    ]);
  });

  it("finds an Invitation by its current code, and nothing for another code", async () => {
    const santos = row("inv-santos", "The Santos family", "2027-01-10T04:00:00Z", ["Maria Santos", "Jose Santos"]);
    const cruz = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([santos, cruz]));

    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-santos".padEnd(22, "A"))))).toEqual(
      Option.some(santos),
    );
    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("Z".repeat(22))))).toEqual(Option.none());
  });

  it("cancels a code, keeping the row in the list with no code", async () => {
    const cruz = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([cruz]));

    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));

    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-cruz".padEnd(22, "A"))))).toEqual(
      Option.none(),
    );
    expect(await Effect.runPromise(store.list)).toEqual([{ ...cruz, link: { _tag: "Cancelled" } }]);
  });

  it("replaces a code, so only the new one finds the Invitation", async () => {
    const cruz = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    const newCode = PersonalLinkCode.make("N".repeat(22));
    await Effect.runPromise(store.put([cruz]));

    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));
    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Active", code: newCode }));

    expect(await Effect.runPromise(store.findByCode(newCode))).toEqual(Option.some({ ...cruz, link: { _tag: "Active", code: newCode } }));
    expect(await Effect.runPromise(store.findByCode(PersonalLinkCode.make("inv-cruz".padEnd(22, "A"))))).toEqual(
      Option.none(),
    );
  });

  it("keeps several cancelled Invitations side by side", async () => {
    const santos = row("inv-santos", "The Santos family", "2027-01-10T04:00:00Z");
    const cruz = row("inv-cruz", "Ana Cruz", "2027-01-11T04:00:00Z");
    await Effect.runPromise(store.put([santos, cruz]));

    await Effect.runPromise(store.setLink(santos.invitationId, { _tag: "Cancelled" }));
    await Effect.runPromise(store.setLink(cruz.invitationId, { _tag: "Cancelled" }));

    expect(await Effect.runPromise(store.list)).toEqual([
      { ...cruz, link: { _tag: "Cancelled" } },
      { ...santos, link: { _tag: "Cancelled" } },
    ]);
  });

  it("fails with a typed error when a stored row can't be read", async () => {
    await env.DB.prepare(
      `INSERT INTO invitation_directory (invitation_id, label, guests, code, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
      .bind("inv-bad", "A corrupt row", "not json", "AAAAAAAAAAAAAAAAAAAAAA", "2027-01-10T04:00:00Z")
      .run();

    const error = await Effect.runPromise(Effect.flip(store.list));
    expect(error._tag).toBe("InvitationDirectoryUnavailable");
    expect(JSON.stringify(error)).not.toContain("A corrupt row");
  });
});
