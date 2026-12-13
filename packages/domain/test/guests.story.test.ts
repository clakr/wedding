import * as Aggregate from "@alchemy.run/domain/Aggregate";
import { Story } from "@alchemy.run/domain/Story";
import { expect, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import { AddGuest, GuestAdded } from "../src/invitation/add-guest.command.ts";
import { AllowPlusOneSlot, PlusOneSlotAllowed } from "../src/invitation/allow-plus-one-slot.command.ts";
import { CreateInvitation, InvitationCreated, PersonalLinkIssued } from "../src/invitation/create-invitation.command.ts";
import { GuestId } from "../src/invitation/guest.ts";
import { GuestNotFound } from "../src/invitation/guest-not-found.rejection.ts";
import { Invitation, InvitationState } from "../src/invitation/invitation.aggregate.ts";
import { InvitationFull } from "../src/invitation/invitation-full.rejection.ts";
import { InvitationDetails } from "../src/invitation/invitation-details.query.ts";
import { InvitationNotFound } from "../src/invitation/invitation-not-found.rejection.ts";
import { Invitations } from "../src/invitation/invitations.query.ts";
import { GuestRemoved, LastGuestOnInvitation, RemoveGuest } from "../src/invitation/remove-guest.command.ts";
import { GuestRenamed, RenameGuest } from "../src/invitation/rename-guest.command.ts";
import {
  PlusOneNamed,
  PlusOneRenamed,
  RsvpDeadlinePassed,
  RsvpGuestsMismatch,
  RsvpSubmitted,
  SubmitRsvp,
} from "../src/invitation/submit-rsvp.command.ts";
import {
  NoOpenPlusOneSlot,
  PlusOneSlotWithdrawn,
  WithdrawPlusOneSlot,
} from "../src/invitation/withdraw-plus-one-slot.command.ts";
import { PersonalLink } from "../src/personal-link/personal-link.aggregate.ts";
import { PersonalLinkInvitation } from "../src/personal-link/personal-link-invitation.query.ts";
import { PersonalLinkRsvps } from "../src/rsvp/personal-link-rsvps.query.ts";
import { RsvpHistory } from "../src/rsvp/rsvp-history.query.ts";
import { Rsvps } from "../src/rsvp/rsvps.query.ts";
import { asCouple, jose, maria, santos, santosCode, santosCreated, story } from "./wedding-story.ts";

const guest3 = GuestId.make("inv-santos.3");
const guest4 = GuestId.make("inv-santos.4");

const answer = (guestId: GuestId, attending: boolean, dietaryNotes = "") => ({ guestId, attending, dietaryNotes });

const newPlusOne = (name: string, attending: boolean, dietaryNotes = "") => ({ name, attending, dietaryNotes });

const submit = (
  answers: ReadonlyArray<ReturnType<typeof answer>>,
  more: {
    readonly newPlusOnes?: ReadonlyArray<ReturnType<typeof newPlusOne>>;
    readonly plusOneNames?: ReadonlyArray<{ readonly guestId: GuestId; readonly name: string }>;
  } = {},
) =>
  new SubmitRsvp({
    invitationId: santos.id,
    code: santosCode,
    answers,
    newPlusOnes: more.newPlusOnes ?? [],
    plusOneNames: more.plusOneNames ?? [],
    message: "",
  });

const allowSlot = [
  Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
  Story.then(santos, new PlusOneSlotAllowed({ openPlusOneSlots: 1 })),
] as const;

const rosaNamed = [
  ...allowSlot,
  Story.clock("2027-02-01T10:00:00Z"),
  Story.when(submit([answer(maria, true), answer(jose, true)], { newPlusOnes: [newPlusOne("Rosa Reyes", true, "Vegan")] })),
  Story.then(
    santos,
    new PlusOneNamed({ guest: { guestId: guest3, name: "Rosa Reyes" }, openPlusOneSlots: 0 }),
    new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true), answer(guest3, true, "Vegan")] }),
  ),
] as const;

const twentyNames = Array.from({ length: 20 }, (_, index) => `Guest ${index + 1}`);

const largeCreated = (names: ReadonlyArray<string>) => [
  asCouple,
  Story.when(new CreateInvitation({ invitationId: santos.id, label: "A large family", guests: names, code: santosCode })),
  Story.then(
    santos,
    new InvitationCreated({
      label: "A large family",
      guests: names.map((name, index) => ({ guestId: GuestId.make(`inv-santos.${index + 1}`), name })),
      code: santosCode,
    }),
  ),
  Story.then(PersonalLink.ref(santosCode), new PersonalLinkIssued({ invitationId: santos.id })),
];

it.describe("AllowPlusOneSlot", () => {
  it.effect("opens a slot the form shows, which nobody counts as attending", () =>
    story(
      ...santosCreated,
      ...allowSlot,
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.then(santos, new PlusOneSlotAllowed({ openPlusOneSlots: 2 })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) => {
        expect(result.openPlusOneSlots).toBe(2);
        expect(result.guests).toHaveLength(2);
      }),
      Story.query(Rsvps, {}, (result) => {
        expect(result.headcounts).toEqual({ attending: 0, declined: 0, noRsvp: 2 });
        expect(result.openPlusOneSlots).toBe(2);
      }),
      Story.query(InvitationDetails, { invitationId: santos.id }, {
        invitationId: santos.id,
        label: "The Santos family",
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false },
          { guestId: jose, name: "Jose Santos", plusOne: false },
        ],
        openPlusOneSlots: 2,
      }),
    ),
  );

  it.effect("refuses a slot that would put more than 20 people on the Invitation", () =>
    story(
      ...largeCreated(twentyNames.slice(0, 19)),
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.then(santos, new PlusOneSlotAllowed({ openPlusOneSlots: 1 })),
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.rejected(new InvitationFull()),
      Story.when(new AddGuest({ invitationId: santos.id, name: "One too many" })),
      Story.rejected(new InvitationFull()),
    ),
  );

  it.effect("refuses an Invitation that was never created", () =>
    story(
      asCouple,
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.rejected(new InvitationNotFound({ invitationId: santos.id })),
    ),
  );
});

it.describe("WithdrawPlusOneSlot", () => {
  it.effect("closes an open slot, so the form no longer offers it", () =>
    story(
      ...santosCreated,
      ...allowSlot,
      Story.when(new WithdrawPlusOneSlot({ invitationId: santos.id })),
      Story.then(santos, new PlusOneSlotWithdrawn({ openPlusOneSlots: 0 })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) => expect(result.openPlusOneSlots).toBe(0)),
      Story.query(Rsvps, {}, (result) => expect(result.openPlusOneSlots).toBe(0)),
      Story.when(submit([answer(maria, true), answer(jose, true)], { newPlusOnes: [newPlusOne("Rosa Reyes", true)] })),
      Story.rejected(new RsvpGuestsMismatch()),
    ),
  );

  it.effect("refuses when no slot is open", () =>
    story(
      ...santosCreated,
      Story.when(new WithdrawPlusOneSlot({ invitationId: santos.id })),
      Story.rejected(new NoOpenPlusOneSlot()),
    ),
  );
});

it.describe("Naming a Plus-one slot through the RSVP", () => {
  it.effect("makes the plus-one a Guest with their own RSVP, counted like any Guest", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) => {
        expect(result.openPlusOneSlots).toBe(0);
        expect(result.guests).toEqual([
          { guestId: maria, name: "Maria Santos", plusOne: false, rsvp: { attending: true, dietaryNotes: "" } },
          { guestId: jose, name: "Jose Santos", plusOne: false, rsvp: { attending: true, dietaryNotes: "" } },
          { guestId: guest3, name: "Rosa Reyes", plusOne: true, rsvp: { attending: true, dietaryNotes: "Vegan" } },
        ]);
      }),
      Story.query(PersonalLinkInvitation, { code: santosCode }, (result) =>
        expect(result.guests).toEqual(["Maria Santos", "Jose Santos", "Rosa Reyes"]),
      ),
      Story.query(Invitations, {}, (rows) =>
        expect(rows[0]?.guests).toEqual(["Maria Santos", "Jose Santos", "Rosa Reyes"]),
      ),
      Story.query(Rsvps, {}, (result) => {
        expect(result.headcounts).toEqual({ attending: 3, declined: 0, noRsvp: 0 });
        expect(result.openPlusOneSlots).toBe(0);
      }),
    ),
  );

  it.effect("leaves an empty slot open, asking no answer for it", () =>
    story(
      ...santosCreated,
      ...allowSlot,
      Story.when(submit([answer(maria, true), answer(jose, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, false)] })),
      Story.query(Rsvps, {}, (result) => {
        expect(result.headcounts).toEqual({ attending: 1, declined: 1, noRsvp: 0 });
        expect(result.openPlusOneSlots).toBe(1);
      }),
    ),
  );

  it.effect("lets the Guests rename their plus-one until the deadline, logging only real changes", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.clock("2027-03-01T10:00:00Z"),
      Story.when(
        submit([answer(maria, true), answer(jose, true), answer(guest3, false)], {
          plusOneNames: [{ guestId: guest3, name: "Rosa Reyes-Cruz" }],
        }),
      ),
      Story.then(
        santos,
        new PlusOneRenamed({ guestId: guest3, name: "Rosa Reyes-Cruz" }),
        new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true), answer(guest3, false)] }),
      ),
      Story.when(
        submit([answer(maria, true), answer(jose, true), answer(guest3, false)], {
          plusOneNames: [{ guestId: guest3, name: "Rosa Reyes-Cruz" }],
        }),
      ),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true), answer(guest3, false)] })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests[2]).toMatchObject({ name: "Rosa Reyes-Cruz", rsvp: { attending: false } }),
      ),
    ),
  );

  it.effect("refuses naming or renaming a plus-one after the deadline", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.then(santos, new PlusOneSlotAllowed({ openPlusOneSlots: 1 })),
      Story.clock("2027-05-15T16:00:00Z"),
      Story.when(
        submit([answer(maria, true), answer(jose, true), answer(guest3, true)], {
          plusOneNames: [{ guestId: guest3, name: "Rosa Cruz" }],
        }),
      ),
      Story.rejected(new RsvpDeadlinePassed()),
      Story.when(
        submit([answer(maria, true), answer(jose, true), answer(guest3, true)], {
          newPlusOnes: [newPlusOne("Pedro Reyes", true)],
        }),
      ),
      Story.rejected(new RsvpDeadlinePassed()),
      Story.then(santos),
    ),
  );

  it.effect.each([
    {
      case: "more names than open slots",
      more: { newPlusOnes: [newPlusOne("Rosa Reyes", true), newPlusOne("Pedro Reyes", true)] },
    },
    { case: "renaming a Guest the couple named", more: { plusOneNames: [{ guestId: jose, name: "Joe Santos" }] } },
    { case: "renaming a Guest who isn't on the Invitation", more: { plusOneNames: [{ guestId: guest4, name: "Ana" }] } },
  ])("refuses $case", ({ more }) =>
    story(
      ...santosCreated,
      ...allowSlot,
      Story.when(submit([answer(maria, true), answer(jose, true)], more)),
      Story.rejected(new RsvpGuestsMismatch()),
    ),
  );

  it.effect("refuses any name when the couple allowed no slot", () =>
    story(
      ...santosCreated,
      Story.when(submit([answer(maria, true), answer(jose, true)], { newPlusOnes: [newPlusOne("Rosa Reyes", true)] })),
      Story.rejected(new RsvpGuestsMismatch()),
    ),
  );

  it.effect("keeps the Invitation within 20 people when the last slot is named", () =>
    story(
      ...largeCreated(twentyNames.slice(0, 19)),
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.then(santos, new PlusOneSlotAllowed({ openPlusOneSlots: 1 })),
      Story.when(
        new SubmitRsvp({
          invitationId: santos.id,
          code: santosCode,
          answers: twentyNames.slice(0, 19).map((_, index) => answer(GuestId.make(`inv-santos.${index + 1}`), true)),
          newPlusOnes: [newPlusOne("Guest 20", true)],
          plusOneNames: [],
          message: "",
        }),
      ),
      Story.then(
        santos,
        new PlusOneNamed({ guest: { guestId: GuestId.make("inv-santos.20"), name: "Guest 20" }, openPlusOneSlots: 0 }),
        new RsvpSubmitted({
          answers: twentyNames.map((_, index) => answer(GuestId.make(`inv-santos.${index + 1}`), true)),
        }),
      ),
      Story.state(santos, (state) => {
        expect(state._tag === "Created" && state.guests.length + state.openPlusOneSlots).toBe(20);
      }),
      Story.when(new AllowPlusOneSlot({ invitationId: santos.id })),
      Story.rejected(new InvitationFull()),
    ),
  );
});

it.describe("SubmitRsvp plus-one input", () => {
  const decode = Schema.decodeUnknownSync(SubmitRsvp);
  const valid = {
    _tag: "SubmitRsvp" as const,
    invitationId: "inv-santos",
    code: santosCode,
    answers: [answer(maria, true)],
    message: "",
  };

  it("reads a submission without plus-one fields as naming nobody", () => {
    expect(decode(valid)).toMatchObject({ newPlusOnes: [], plusOneNames: [] });
  });

  it("trims plus-one names", () => {
    const command = decode({
      ...valid,
      newPlusOnes: [newPlusOne("  Rosa Reyes  ", true)],
      plusOneNames: [{ guestId: guest3, name: " Rosa " }],
    });
    expect(command.newPlusOnes[0]?.name).toBe("Rosa Reyes");
    expect(command.plusOneNames[0]?.name).toBe("Rosa");
  });

  it.each([
    { case: "an empty name for a named plus-one", input: { ...valid, plusOneNames: [{ guestId: guest3, name: "  " }] } },
    { case: "an empty name for a new plus-one", input: { ...valid, newPlusOnes: [newPlusOne(" ", true)] } },
    { case: "a name over 80 characters", input: { ...valid, newPlusOnes: [newPlusOne("x".repeat(81), true)] } },
  ])("refuses $case", ({ input }) => {
    expect(() => decode(input)).toThrow();
  });
});

it.describe("AddGuest", () => {
  it.effect("adds a named Guest with the next Guest id", () =>
    story(
      ...santosCreated,
      Story.when(new AddGuest({ invitationId: santos.id, name: "Lola Santos" })),
      Story.then(santos, new GuestAdded({ guest: { guestId: guest3, name: "Lola Santos" } })),
      Story.query(Invitations, {}, (rows) => expect(rows[0]?.guests).toEqual(["Maria Santos", "Jose Santos", "Lola Santos"])),
      Story.query(Rsvps, {}, (result) => expect(result.headcounts).toEqual({ attending: 0, declined: 0, noRsvp: 3 })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests[2]).toEqual({ guestId: guest3, name: "Lola Santos", plusOne: false, rsvp: null }),
      ),
    ),
  );

  it.effect("trims the name", () =>
    story(
      ...santosCreated,
      Story.when(Schema.decodeUnknownSync(AddGuest)({ _tag: "AddGuest", invitationId: santos.id, name: "  Lola  " })),
      Story.then(santos, new GuestAdded({ guest: { guestId: guest3, name: "Lola" } })),
    ),
  );

  it.effect("never reuses a removed Guest's id, so a new Guest starts with no RSVP history", () =>
    story(
      ...santosCreated,
      Story.when(submit([answer(maria, true), answer(jose, true, "No pork")])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true, "No pork")] })),
      Story.when(new AddGuest({ invitationId: santos.id, name: "Lola Santos" })),
      Story.then(santos, new GuestAdded({ guest: { guestId: guest3, name: "Lola Santos" } })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: guest3 })),
      Story.then(santos, new GuestRemoved({ guestId: guest3 })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: jose })),
      Story.then(santos, new GuestRemoved({ guestId: jose })),
      Story.when(new AddGuest({ invitationId: santos.id, name: "Jose Santos" })),
      Story.then(santos, new GuestAdded({ guest: { guestId: guest4, name: "Jose Santos" } })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests).toEqual([
          { guestId: maria, name: "Maria Santos", plusOne: false, rsvp: { attending: true, dietaryNotes: "" } },
          { guestId: guest4, name: "Jose Santos", plusOne: false, rsvp: null },
        ]),
      ),
    ),
  );

  it.effect("names a plus-one after a removal with a new id too", () =>
    story(
      ...santosCreated,
      Story.when(new AddGuest({ invitationId: santos.id, name: "Lola Santos" })),
      Story.then(santos, new GuestAdded({ guest: { guestId: guest3, name: "Lola Santos" } })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: guest3 })),
      Story.then(santos, new GuestRemoved({ guestId: guest3 })),
      ...allowSlot,
      Story.when(submit([answer(maria, true), answer(jose, true)], { newPlusOnes: [newPlusOne("Rosa Reyes", true)] })),
      Story.then(
        santos,
        new PlusOneNamed({ guest: { guestId: guest4, name: "Rosa Reyes" }, openPlusOneSlots: 0 }),
        new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true), answer(guest4, true)] }),
      ),
    ),
  );

  it("continues the Guest numbers of an Invitation stored before #8", () => {
    const stored = Schema.decodeUnknownSync(Schema.toCodecJson(InvitationState))({
      _tag: "Created",
      label: "The Santos family",
      guests: [
        { guestId: maria, name: "Maria Santos" },
        { guestId: jose, name: "Jose Santos" },
      ],
      code: santosCode,
    });
    expect(stored).toEqual({
      _tag: "Created",
      label: "The Santos family",
      guests: [
        { guestId: maria, name: "Maria Santos", plusOne: false },
        { guestId: jose, name: "Jose Santos", plusOne: false },
      ],
      code: santosCode,
      openPlusOneSlots: 0,
      nextGuestNumber: 3,
    });
    const now = DateTime.makeUnsafe("2027-01-12T00:00:00Z");
    const removed = Aggregate.predict(Invitation, stored, new RemoveGuest({ invitationId: santos.id, guestId: jose }), { now });
    expect(removed._tag).toBe("Accepted");
    if (removed._tag !== "Accepted") return;
    const added = Aggregate.predict(Invitation, removed.state, new AddGuest({ invitationId: santos.id, name: "Lola" }), {
      now,
    });
    expect(added).toMatchObject({ _tag: "Accepted", events: [{ guest: { guestId: guest3, name: "Lola" } }] });
  });
});

it.describe("RenameGuest", () => {
  it.effect("renames any Guest, a named plus-one too, keeping their RSVPs", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.when(new RenameGuest({ invitationId: santos.id, guestId: jose, name: "José Santos" })),
      Story.then(santos, new GuestRenamed({ guestId: jose, name: "José Santos" })),
      Story.when(new RenameGuest({ invitationId: santos.id, guestId: guest3, name: "Rosa Cruz" })),
      Story.then(santos, new GuestRenamed({ guestId: guest3, name: "Rosa Cruz" })),
      Story.when(new RenameGuest({ invitationId: santos.id, guestId: guest3, name: "Rosa Cruz" })),
      Story.then(santos),
      Story.query(Invitations, {}, (rows) => expect(rows[0]?.guests).toEqual(["Maria Santos", "José Santos", "Rosa Cruz"])),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests.map(({ name, plusOne, rsvp }) => [name, plusOne, rsvp?.attending])).toEqual([
          ["Maria Santos", false, true],
          ["José Santos", false, true],
          ["Rosa Cruz", true, true],
        ]),
      ),
    ),
  );

  it.effect.each([
    { case: "a Guest who was never on the Invitation", guestId: guest4 },
    { case: "a Guest from another Invitation", guestId: GuestId.make("inv-cruz.1") },
  ])("refuses $case", ({ guestId }) =>
    story(
      ...santosCreated,
      Story.when(new RenameGuest({ invitationId: santos.id, guestId, name: "Someone" })),
      Story.rejected(new GuestNotFound({ guestId })),
    ),
  );
});

it.describe("RemoveGuest", () => {
  it.effect("takes the Guest off the form and the headcounts, keeping their past RSVPs in history", () =>
    story(
      ...santosCreated,
      Story.clock("2027-02-01T10:00:00Z"),
      Story.when(submit([answer(maria, true), answer(jose, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, false)] })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: jose })),
      Story.then(santos, new GuestRemoved({ guestId: jose })),
      Story.query(Rsvps, {}, (result) => {
        expect(result.guests.map((guest) => guest.guestId)).toEqual([maria]);
        expect(result.headcounts).toEqual({ attending: 1, declined: 0, noRsvp: 0 });
      }),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests.map((guest) => guest.guestId)).toEqual([maria]),
      ),
      Story.query(Invitations, {}, (rows) => expect(rows[0]?.guests).toEqual(["Maria Santos"])),
      Story.query(RsvpHistory, { invitationId: santos.id }, (result) => {
        expect(result.guests.map((guest) => guest.guestId)).toEqual([maria]);
        expect(result.removedGuests).toEqual([{ guestId: jose, name: "Jose Santos" }]);
        expect(result.submissions).toEqual([
          {
            seq: 2,
            submittedAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z"),
            answers: [answer(maria, true), answer(jose, false)],
          },
        ]);
      }),
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.rejected(new RsvpGuestsMismatch()),
      Story.when(submit([answer(maria, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, false)] })),
    ),
  );

  it.effect("uses up a named plus-one's slot instead of reopening it", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: guest3 })),
      Story.then(santos, new GuestRemoved({ guestId: guest3 })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) => {
        expect(result.openPlusOneSlots).toBe(0);
        expect(result.guests).toHaveLength(2);
      }),
      Story.query(Rsvps, {}, (result) => expect(result.headcounts).toEqual({ attending: 2, declined: 0, noRsvp: 0 })),
    ),
  );

  it.effect("refuses to remove the last Guest", () =>
    story(
      ...santosCreated,
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: jose })),
      Story.then(santos, new GuestRemoved({ guestId: jose })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: maria })),
      Story.rejected(new LastGuestOnInvitation()),
    ),
  );

  it.effect("refuses a Guest who is no longer on the Invitation", () =>
    story(
      ...santosCreated,
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: jose })),
      Story.then(santos, new GuestRemoved({ guestId: jose })),
      Story.when(new RemoveGuest({ invitationId: santos.id, guestId: jose })),
      Story.rejected(new GuestNotFound({ guestId: jose })),
      Story.when(new RenameGuest({ invitationId: santos.id, guestId: jose, name: "Jose" })),
      Story.rejected(new GuestNotFound({ guestId: jose })),
    ),
  );
});

it.describe("InvitationDetails", () => {
  it.effect("refuses an Invitation that doesn't exist", () =>
    story(
      asCouple,
      Story.query(InvitationDetails, { invitationId: santos.id }),
      Story.rejected(new InvitationNotFound({ invitationId: santos.id })),
    ),
  );

  it.effect("lists Guests in order, marking named plus-ones", () =>
    story(
      ...santosCreated,
      ...rosaNamed,
      Story.query(InvitationDetails, { invitationId: santos.id }, (result) =>
        expect(result.guests).toEqual([
          { guestId: maria, name: "Maria Santos", plusOne: false },
          { guestId: jose, name: "Jose Santos", plusOne: false },
          { guestId: guest3, name: "Rosa Reyes", plusOne: true },
        ]),
      ),
    ),
  );
});

it.describe("Guest edits input", () => {
  it.each([
    { case: "a blank name to add", make: () => Schema.decodeUnknownSync(AddGuest)({ _tag: "AddGuest", invitationId: "inv-santos", name: " " }) },
    {
      case: "a blank name to rename to",
      make: () =>
        Schema.decodeUnknownSync(RenameGuest)({ _tag: "RenameGuest", invitationId: "inv-santos", guestId: jose, name: "" }),
    },
    {
      case: "a name over 80 characters",
      make: () =>
        Schema.decodeUnknownSync(AddGuest)({ _tag: "AddGuest", invitationId: "inv-santos", name: "x".repeat(81) }),
    },
  ])("refuses $case", ({ make }) => {
    expect(make).toThrow();
  });
});
