import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { guestIdFor } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { PersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { makeD1InvitationDirectoryStore } from "../src/d1-invitation-directory-store.ts";
import { makeD1RsvpBookStore } from "../src/d1-rsvp-book-store.ts";

const db = env.MIGRATION_DB;
const santos = InvitationId.make("inv-santos");
const maria = guestIdFor(santos, 1);
const jose = guestIdFor(santos, 2);
const code = PersonalLinkCode.make("AAAAAAAAAAAAAAAAAAAAAA");

describe("Migration 0004", () => {
  it("carries Invitations, Guests and answers written before it over to Guest rows keyed by Guest id", async () => {
    await applyD1Migrations(db, env.TEST_MIGRATIONS.slice(0, 3));
    await db.batch([
      db
        .prepare(`INSERT INTO invitation_directory (invitation_id, label, guests, code, created_at) VALUES (?, ?, ?, ?, ?)`)
        .bind(santos, "The Santos family", JSON.stringify(["Maria Santos", "Jose Santos"]), code, "2027-01-10T04:00:00.000Z"),
      db
        .prepare(`INSERT INTO rsvp_invitation (invitation_id, label, created_at) VALUES (?, ?, ?)`)
        .bind(santos, "The Santos family", "2027-01-10T04:00:00.000Z"),
      db.prepare(`INSERT INTO rsvp_guest (invitation_id, position, guest_id, name) VALUES (?, ?, ?, ?)`).bind(santos, 0, maria, "Maria Santos"),
      db.prepare(`INSERT INTO rsvp_guest (invitation_id, position, guest_id, name) VALUES (?, ?, ?, ?)`).bind(santos, 1, jose, "Jose Santos"),
      db
        .prepare(
          `INSERT INTO rsvp_answer (invitation_id, seq, guest_id, attending, dietary_notes, submitted_at) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(santos, 2, jose, 1, "", "2027-02-01T10:00:00.000Z"),
    ]);

    await applyD1Migrations(db, env.TEST_MIGRATIONS);

    const directory = makeD1InvitationDirectoryStore(Effect.succeed(db));
    const book = makeD1RsvpBookStore(Effect.succeed(db));
    expect(await Effect.runPromise(directory.findByCode(code))).toEqual(
      Option.some({
        invitationId: santos,
        label: "The Santos family",
        guests: ["Maria Santos", "Jose Santos"],
        link: { _tag: "Active", code },
        createdAt: DateTime.makeUnsafe("2027-01-10T04:00:00Z"),
      }),
    );

    await Effect.runPromise(
      directory.changeGuests([{ _tag: "Renamed", invitationId: santos, seq: 3, guestId: jose, name: "José Santos" }]),
    );
    await Effect.runPromise(
      book.record([
        { _tag: "Renamed", invitationId: santos, seq: 3, guestId: jose, name: "José Santos" },
        { _tag: "Removed", invitationId: santos, seq: 4, guestId: maria },
      ]),
    );

    expect((await Effect.runPromise(directory.list))[0]?.guests).toEqual(["Maria Santos", "José Santos"]);
    expect(await Effect.runPromise(book.current)).toEqual({
      guests: [
        {
          invitationId: santos,
          label: "The Santos family",
          guestId: jose,
          name: "José Santos",
          rsvp: { attending: true, dietaryNotes: "", submittedAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z") },
        },
      ],
      openPlusOneSlots: 0,
    });
  });
});
