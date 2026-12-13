import { env } from "cloudflare:workers";
import { GuestId } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { RsvpBookEntry } from "@wedding/domain/rsvp/rsvp-book-store";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { describe, expect, it } from "vitest";
import { makeD1RsvpBookStore, toSubmissions } from "../src/d1-rsvp-book-store.ts";

const store = makeD1RsvpBookStore(Effect.succeed(env.DB));
const run = <A, E>(effect: Effect.Effect<A, E>) => Effect.runPromise(effect);

const santos = InvitationId.make("inv-santos");
const maria = GuestId.make("inv-santos.1");
const jose = GuestId.make("inv-santos.2");
const cruz = InvitationId.make("inv-cruz");
const ana = GuestId.make("inv-cruz.1");

const at = (iso: string) => DateTime.makeUnsafe(iso);

const santosCreated: RsvpBookEntry = {
  _tag: "Invitation",
  invitationId: santos,
  seq: 1,
  label: "The Santos family",
  guests: [
    { guestId: maria, name: "Maria Santos" },
    { guestId: jose, name: "Jose Santos" },
  ],
  createdAt: at("2027-01-10T04:00:00Z"),
};

const cruzCreated: RsvpBookEntry = {
  _tag: "Invitation",
  invitationId: cruz,
  seq: 1,
  label: "Ana Cruz",
  guests: [{ guestId: ana, name: "Ana Cruz" }],
  createdAt: at("2027-01-11T04:00:00Z"),
};

const submitted = (
  seq: number,
  submittedAt: string,
  answers: ReadonlyArray<readonly [GuestId, boolean, string]>,
): RsvpBookEntry => ({
  _tag: "Submission",
  invitationId: santos,
  seq,
  submittedAt: at(submittedAt),
  answers: answers.map(([guestId, attending, dietaryNotes]) => ({ guestId, attending, dietaryNotes })),
});

const sent = (seq: number, sentAt: string, message: string): RsvpBookEntry => ({
  _tag: "Message",
  invitationId: santos,
  seq,
  sentAt: at(sentAt),
  message,
});

const firstSubmission = submitted(5, "2027-02-01T10:00:00Z", [
  [maria, true, "Vegetarian"],
  [jose, true, ""],
]);
const latestSubmission = submitted(7, "2027-03-01T10:00:00Z", [
  [maria, true, "Pescatarian"],
  [jose, false, ""],
]);
const history = [santosCreated, firstSubmission, sent(6, "2027-02-01T10:00:00Z", "So excited"), latestSubmission];

describe("D1 RSVP book", () => {
  it("knows nothing of an Invitation it wasn't given", async () => {
    expect(await run(store.invitation(santos))).toEqual(Option.none());
    expect(await run(store.current)).toEqual({ guests: [], openPlusOneSlots: 0 });
  });

  it("keeps every submission and message of an Invitation, oldest first, with Guests in order", async () => {
    await run(store.record(history));

    expect(await run(store.invitation(santos))).toEqual(
      Option.some({
        invitationId: santos,
        label: "The Santos family",
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false },
          { guestId: jose, name: "Jose Santos", plusOne: false },
        ],
        removedGuests: [],
        openPlusOneSlots: 0,
        submissions: [
          {
            seq: 5,
            submittedAt: at("2027-02-01T10:00:00Z"),
            answers: [
              { guestId: maria, attending: true, dietaryNotes: "Vegetarian" },
              { guestId: jose, attending: true, dietaryNotes: "" },
            ],
          },
          {
            seq: 7,
            submittedAt: at("2027-03-01T10:00:00Z"),
            answers: [
              { guestId: maria, attending: true, dietaryNotes: "Pescatarian" },
              { guestId: jose, attending: false, dietaryNotes: "" },
            ],
          },
        ],
        messages: [{ seq: 6, message: "So excited", sentAt: at("2027-02-01T10:00:00Z") }],
      }),
    );
  });

  it("lists every Guest's latest answer, Invitations newest first, and no answer for Guests with no RSVP yet", async () => {
    await run(store.record([...history, cruzCreated]));

    expect((await run(store.current)).guests).toEqual([
      { invitationId: cruz, label: "Ana Cruz", guestId: ana, name: "Ana Cruz", rsvp: null },
      {
        invitationId: santos,
        label: "The Santos family",
        guestId: maria,
        name: "Maria Santos",
        rsvp: { attending: true, dietaryNotes: "Pescatarian", submittedAt: at("2027-03-01T10:00:00Z") },
      },
      {
        invitationId: santos,
        label: "The Santos family",
        guestId: jose,
        name: "Jose Santos",
        rsvp: { attending: false, dietaryNotes: "", submittedAt: at("2027-03-01T10:00:00Z") },
      },
    ]);
  });

  it("takes the latest answer by stream position, whatever order entries arrive in", async () => {
    await run(store.record([santosCreated, latestSubmission]));
    await run(store.record([firstSubmission]));

    const [first] = (await run(store.current)).guests;
    expect(first?.rsvp).toMatchObject({ dietaryNotes: "Pescatarian" });
  });

  it("changes nothing when the same entries are written again", async () => {
    await run(store.record(history));
    const once = await run(store.invitation(santos));
    const listedOnce = await run(store.current);

    await run(store.record(history));
    await run(store.record([...history].reverse()));

    expect(await run(store.invitation(santos))).toEqual(once);
    expect(await run(store.current)).toEqual(listedOnce);
  });

  const rosa = GuestId.make("inv-santos.3");
  const guestChanges: ReadonlyArray<RsvpBookEntry> = [
    { _tag: "OpenPlusOneSlots", invitationId: santos, seq: 2, openPlusOneSlots: 2 },
    { _tag: "Joined", invitationId: santos, seq: 3, guest: { guestId: rosa, name: "Rosa Reyes" }, plusOne: true },
    { _tag: "OpenPlusOneSlots", invitationId: santos, seq: 3, openPlusOneSlots: 1 },
    submitted(4, "2027-02-01T10:00:00Z", [
      [maria, true, ""],
      [jose, false, ""],
      [rosa, true, "Vegan"],
    ]),
    { _tag: "Renamed", invitationId: santos, seq: 5, guestId: rosa, name: "Rosa Cruz" },
    { _tag: "Removed", invitationId: santos, seq: 6, guestId: jose },
  ];

  it("keeps the current Guests, the removed ones with their past answers, and the open Plus-one slots", async () => {
    await run(store.record([santosCreated, ...guestChanges, cruzCreated]));

    expect(await run(store.invitation(santos))).toEqual(
      Option.some({
        invitationId: santos,
        label: "The Santos family",
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false },
          { guestId: rosa, name: "Rosa Cruz", plusOne: true },
        ],
        removedGuests: [{ guestId: jose, name: "Jose Santos" }],
        openPlusOneSlots: 1,
        submissions: [
          {
            seq: 4,
            submittedAt: at("2027-02-01T10:00:00Z"),
            answers: [
              { guestId: maria, attending: true, dietaryNotes: "" },
              { guestId: jose, attending: false, dietaryNotes: "" },
              { guestId: rosa, attending: true, dietaryNotes: "Vegan" },
            ],
          },
        ],
        messages: [],
      }),
    );
    expect(await run(store.current)).toEqual({
      guests: [
        { invitationId: cruz, label: "Ana Cruz", guestId: ana, name: "Ana Cruz", rsvp: null },
        {
          invitationId: santos,
          label: "The Santos family",
          guestId: maria,
          name: "Maria Santos",
          rsvp: { attending: true, dietaryNotes: "", submittedAt: at("2027-02-01T10:00:00Z") },
        },
        {
          invitationId: santos,
          label: "The Santos family",
          guestId: rosa,
          name: "Rosa Cruz",
          rsvp: { attending: true, dietaryNotes: "Vegan", submittedAt: at("2027-02-01T10:00:00Z") },
        },
      ],
      openPlusOneSlots: 1,
    });
  });

  it("keeps the newest name and open slots when Guest changes come again, in any order", async () => {
    await run(store.record([santosCreated, ...guestChanges]));
    const once = await run(store.invitation(santos));

    await run(store.record([santosCreated, ...guestChanges]));
    await run(store.record([...guestChanges].reverse()));
    await run(store.record([{ _tag: "OpenPlusOneSlots", invitationId: santos, seq: 2, openPlusOneSlots: 2 }]));

    expect(await run(store.invitation(santos))).toEqual(once);
  });

  it("fails with a typed error when a stored row can't be read", async () => {
    await run(store.record([santosCreated]));
    await env.DB.prepare(
      `INSERT INTO rsvp_answer (invitation_id, seq, guest_id, attending, dietary_notes, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(santos, 2, maria, 7, "A corrupt note", "not a time")
      .run();

    const error = await run(Effect.flip(store.invitation(santos)));
    expect(error._tag).toBe("RsvpBookUnavailable");
    expect(JSON.stringify(error)).not.toContain("A corrupt note");
    expect((await run(Effect.flip(store.current)))._tag).toBe("RsvpBookUnavailable");
  });

  it("groups answers into submissions by seq, oldest first, whatever order the rows come in", () => {
    const row = (seq: number, guestId: GuestId, attending: boolean, submittedAt: string) => ({
      invitation_id: santos,
      seq,
      guest_id: guestId,
      attending,
      dietary_notes: "",
      submitted_at: at(submittedAt),
    });

    expect(
      toSubmissions([
        row(7, maria, true, "2027-03-01T10:00:00Z"),
        row(5, maria, false, "2027-02-01T10:00:00Z"),
        row(7, jose, false, "2027-03-01T10:00:00Z"),
        row(5, jose, true, "2027-02-01T10:00:00Z"),
      ]),
    ).toEqual([
      {
        seq: 5,
        submittedAt: at("2027-02-01T10:00:00Z"),
        answers: [
          { guestId: maria, attending: false, dietaryNotes: "" },
          { guestId: jose, attending: true, dietaryNotes: "" },
        ],
      },
      {
        seq: 7,
        submittedAt: at("2027-03-01T10:00:00Z"),
        answers: [
          { guestId: maria, attending: true, dietaryNotes: "" },
          { guestId: jose, attending: false, dietaryNotes: "" },
        ],
      },
    ]);
  });
});
