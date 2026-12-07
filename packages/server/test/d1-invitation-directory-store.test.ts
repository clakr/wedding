import { env } from "cloudflare:workers";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { InvitationRow } from "@wedding/domain/invitation/invitation-directory-store";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import { describe, expect, it } from "vitest";
import { makeD1InvitationDirectoryStore } from "../src/d1-invitation-directory-store.ts";

const store = makeD1InvitationDirectoryStore(Effect.succeed(env.DB));

const row = (id: string, label: string, createdAt: string, guests = [label]): InvitationRow => ({
  invitationId: InvitationId.make(id),
  label,
  guests,
  code: PersonalLinkCode.make(id.padEnd(22, "A")),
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
