import { Story } from "@alchemy.run/domain/Story";
import { expect, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { CancelPersonalLink, PersonalLinkCancelled } from "../src/invitation/cancel-personal-link.command.ts";
import {
  CreateInvitation,
  InvitationCreated,
  PersonalLinkIssued,
} from "../src/invitation/create-invitation.command.ts";
import { GuestId } from "../src/invitation/guest.ts";
import { Invitation } from "../src/invitation/invitation.aggregate.ts";
import { InvitationId } from "../src/invitation/invitation.id.ts";
import { InvitationNotFound } from "../src/invitation/invitation-not-found.rejection.ts";
import {
  PersonalLinkReissued,
  ReissuePersonalLink,
} from "../src/invitation/reissue-personal-link.command.ts";
import {
  MessageToTheCoupleSent,
  RsvpDeadlinePassed,
  RsvpGuestsMismatch,
  RsvpSubmitted,
  SubmitRsvp,
} from "../src/invitation/submit-rsvp.command.ts";
import { PersonalLink } from "../src/personal-link/personal-link.aggregate.ts";
import { PersonalLinkCode } from "../src/personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../src/personal-link/personal-link-not-found.rejection.ts";
import { PersonalLinkRsvps } from "../src/rsvp/personal-link-rsvps.query.ts";
import { RsvpBookStore, RsvpBookUnavailable } from "../src/rsvp/rsvp-book-store.ts";
import { RsvpHistory } from "../src/rsvp/rsvp-history.query.ts";
import { Rsvps } from "../src/rsvp/rsvps.query.ts";
import { asCouple, jose, maria, santos, santosCode, santosCreated, story, weddingStory } from "./wedding-story.ts";

const cruz = Invitation.ref(InvitationId.make("inv-cruz"));
const cruzCode = PersonalLinkCode.make("CCCCCCCCCCCCCCCCCCCCCC");
const ana = GuestId.make("inv-cruz.1");

const cruzCreated = [
  asCouple,
  Story.clock("2027-01-11T04:00:00Z"),
  Story.when(
    new CreateInvitation({ invitationId: cruz.id, label: "Ana Cruz", guests: ["Ana Cruz"], code: cruzCode }),
  ),
  Story.then(
    cruz,
    new InvitationCreated({ label: "Ana Cruz", guests: [{ guestId: ana, name: "Ana Cruz" }], code: cruzCode }),
  ),
  Story.then(PersonalLink.ref(cruzCode), new PersonalLinkIssued({ invitationId: cruz.id })),
] as const;

const answer = (guestId: GuestId, attending: boolean, dietaryNotes = "") => ({ guestId, attending, dietaryNotes });

const submit = (
  answers: ReadonlyArray<ReturnType<typeof answer>>,
  message = "",
  code: PersonalLinkCode = santosCode,
) => new SubmitRsvp({ invitationId: santos.id, code, answers, newPlusOnes: [], plusOneNames: [], message });

it.describe("SubmitRsvp", () => {
  it.effect("records each Guest's own answer, dietary notes and the message to the couple", () =>
    story(
      ...santosCreated,
      Story.clock("2027-02-01T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Vegetarian"), answer(jose, false)], "See you there!")),
      Story.then(
        santos,
        new RsvpSubmitted({ answers: [answer(maria, true, "Vegetarian"), answer(jose, false)] }),
        new MessageToTheCoupleSent({ message: "See you there!" }),
      ),
      Story.query(PersonalLinkRsvps, { code: santosCode }, {
        invitationId: santos.id,
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false, rsvp: { attending: true, dietaryNotes: "Vegetarian" } },
          { guestId: jose, name: "Jose Santos", plusOne: false, rsvp: { attending: false, dietaryNotes: "" } },
        ],
        openPlusOneSlots: 0,
        messages: [{ seq: 3, message: "See you there!", sentAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z") }],
      }),
    ),
  );

  it.effect("shows no answer for a Guest before anyone has sent an RSVP", () =>
    story(
      ...santosCreated,
      Story.query(PersonalLinkRsvps, { code: santosCode }, {
        invitationId: santos.id,
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false, rsvp: null },
          { guestId: jose, name: "Jose Santos", plusOne: false, rsvp: null },
        ],
        openPlusOneSlots: 0,
        messages: [],
      }),
    ),
  );

  it.effect("records no message when it is empty after trimming", () =>
    story(
      ...santosCreated,
      Story.when(
        Schema.decodeUnknownSync(SubmitRsvp)({
          _tag: "SubmitRsvp",
          invitationId: santos.id,
          code: santosCode,
          answers: [answer(maria, true, "  No nuts  "), answer(jose, true, "   ")],
          message: "   ",
        }),
      ),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true, "No nuts"), answer(jose, true)] })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) => expect(result.messages).toEqual([])),
    ),
  );

  it.effect("drops dietary notes for a Guest who isn't coming", () =>
    story(
      ...santosCreated,
      Story.when(submit([answer(maria, false, "Vegan"), answer(jose, true, "Vegan")])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, false), answer(jose, true, "Vegan")] })),
    ),
  );

  it.effect("keeps the Invitation's Guest order whatever order the answers come in", () =>
    story(
      ...santosCreated,
      Story.when(submit([answer(jose, true), answer(maria, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, false), answer(jose, true)] })),
    ),
  );

  it.effect("lets the latest submission win while keeping every earlier one and every message", () =>
    story(
      ...santosCreated,
      Story.clock("2027-02-01T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Vegetarian"), answer(jose, true)], "So excited")),
      Story.then(
        santos,
        new RsvpSubmitted({ answers: [answer(maria, true, "Vegetarian"), answer(jose, true)] }),
        new MessageToTheCoupleSent({ message: "So excited" }),
      ),
      Story.clock("2027-03-01T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Pescatarian"), answer(jose, false)], "Jose can't make it, sorry")),
      Story.then(
        santos,
        new RsvpSubmitted({ answers: [answer(maria, true, "Pescatarian"), answer(jose, false)] }),
        new MessageToTheCoupleSent({ message: "Jose can't make it, sorry" }),
      ),
      Story.clock("2027-03-02T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Pescatarian"), answer(jose, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true, "Pescatarian"), answer(jose, false)] })),
      Story.query(PersonalLinkRsvps, { code: santosCode }, {
        invitationId: santos.id,
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false, rsvp: { attending: true, dietaryNotes: "Pescatarian" } },
          { guestId: jose, name: "Jose Santos", plusOne: false, rsvp: { attending: false, dietaryNotes: "" } },
        ],
        openPlusOneSlots: 0,
        messages: [
          { seq: 3, message: "So excited", sentAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z") },
          { seq: 5, message: "Jose can't make it, sorry", sentAt: DateTime.makeUnsafe("2027-03-01T10:00:00Z") },
        ],
      }),
      Story.query(RsvpHistory, { invitationId: santos.id }, {
        invitationId: santos.id,
        label: "The Santos family",
        guests: [
          { guestId: maria, name: "Maria Santos", plusOne: false },
          { guestId: jose, name: "Jose Santos", plusOne: false },
        ],
        removedGuests: [],
        openPlusOneSlots: 0,
        submissions: [
          {
            seq: 6,
            submittedAt: DateTime.makeUnsafe("2027-03-02T10:00:00Z"),
            answers: [answer(maria, true, "Pescatarian"), answer(jose, false)],
          },
          {
            seq: 4,
            submittedAt: DateTime.makeUnsafe("2027-03-01T10:00:00Z"),
            answers: [answer(maria, true, "Pescatarian"), answer(jose, false)],
          },
          {
            seq: 2,
            submittedAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z"),
            answers: [answer(maria, true, "Vegetarian"), answer(jose, true)],
          },
        ],
        messages: [
          { seq: 5, message: "Jose can't make it, sorry", sentAt: DateTime.makeUnsafe("2027-03-01T10:00:00Z") },
          { seq: 3, message: "So excited", sentAt: DateTime.makeUnsafe("2027-02-01T10:00:00Z") },
        ],
      }),
    ),
  );

  it.effect("accepts an RSVP in the last millisecond of May 15 PHT", () =>
    story(
      ...santosCreated,
      Story.clock("2027-05-15T15:59:59.999Z"),
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true)] })),
    ),
  );

  it.effect.each([
    { when: "at exactly 2027-05-16 00:00 PHT", at: "2027-05-15T16:00:00.000Z" },
    { when: "one millisecond after it", at: "2027-05-15T16:00:00.001Z" },
  ])("refuses an RSVP $when", ({ at }) =>
    story(
      ...santosCreated,
      Story.clock(at),
      Story.when(submit([answer(maria, true), answer(jose, true)], "Too late?")),
      Story.rejected(new RsvpDeadlinePassed()),
      Story.then(santos),
    ),
  );

  it.effect("refuses an RSVP after the deadline, keeping the answers given before it", () =>
    story(
      ...santosCreated,
      Story.clock("2027-05-01T00:00:00Z"),
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true)] })),
      Story.clock("2027-06-01T00:00:00Z"),
      Story.when(submit([answer(maria, false), answer(jose, false)])),
      Story.rejected(new RsvpDeadlinePassed()),
      Story.then(santos),
      Story.query(PersonalLinkRsvps, { code: santosCode }, (result) =>
        expect(result.guests.map((guest) => guest.rsvp?.attending)).toEqual([true, true]),
      ),
    ),
  );

  it.effect("refuses a code that isn't the Invitation's", () =>
    story(
      ...santosCreated,
      Story.when(submit([answer(maria, true), answer(jose, true)], "", cruzCode)),
      Story.rejected(new PersonalLinkNotFound()),
    ),
  );

  it.effect("refuses an Invitation that was never created", () =>
    story(
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.rejected(new PersonalLinkNotFound()),
    ),
  );

  it.effect("refuses a cancelled code", () =>
    story(
      ...santosCreated,
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos, new PersonalLinkCancelled({ code: santosCode })),
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.rejected(new PersonalLinkNotFound()),
    ),
  );

  it.effect("refuses the old code after a reissue, and takes the new one", () => {
    const newCode = PersonalLinkCode.make("NNNNNNNNNNNNNNNNNNNNNN");
    return story(
      ...santosCreated,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: newCode })),
      Story.then(santos, new PersonalLinkReissued({ code: newCode })),
      Story.then(PersonalLink.ref(newCode), new PersonalLinkIssued({ invitationId: santos.id })),
      Story.when(submit([answer(maria, true), answer(jose, true)])),
      Story.rejected(new PersonalLinkNotFound()),
      Story.when(submit([answer(maria, true), answer(jose, true)], "", newCode)),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true), answer(jose, true)] })),
    );
  });

  it.effect.each([
    { case: "a Guest left out", answers: [answer(maria, true)] },
    { case: "a Guest answered twice", answers: [answer(maria, true), answer(maria, false)] },
    {
      case: "a Guest from another Invitation",
      answers: [answer(maria, true), answer(jose, true), answer(ana, true)],
    },
    { case: "a stranger in place of a Guest", answers: [answer(maria, true), answer(ana, true)] },
  ])("refuses $case", ({ answers }) =>
    story(...santosCreated, Story.when(submit(answers)), Story.rejected(new RsvpGuestsMismatch())),
  );
});

it.describe("SubmitRsvp input", () => {
  const decode = Schema.decodeUnknownSync(SubmitRsvp);
  const valid = {
    _tag: "SubmitRsvp" as const,
    invitationId: "inv-santos",
    code: santosCode,
    answers: [answer(maria, true)],
    message: "",
  };

  it.each([
    { case: "dietary notes over 200 characters", input: { ...valid, answers: [answer(maria, true, "x".repeat(201))] } },
    { case: "a message over 1000 characters", input: { ...valid, message: "x".repeat(1001) } },
    { case: "no answers", input: { ...valid, answers: [] } },
    { case: "a code that isn't 22 URL-safe characters", input: { ...valid, code: "not a code" } },
  ])("refuses $case", ({ input }) => {
    expect(() => decode(input)).toThrow();
  });

  it("measures the limits after trimming", () => {
    const command = decode({
      ...valid,
      answers: [answer(maria, true, ` ${"x".repeat(200)} `)],
      message: ` ${"y".repeat(1000)} `,
    });
    expect(command.answers[0]?.dietaryNotes).toHaveLength(200);
    expect(command.message).toHaveLength(1000);
  });
});

it.describe("PersonalLinkRsvps", () => {
  it.effect("finds nothing for a cancelled code, or something that isn't a code", () =>
    story(
      ...santosCreated,
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos, new PersonalLinkCancelled({ code: santosCode })),
      Story.query(PersonalLinkRsvps, { code: santosCode }),
      Story.rejected(new PersonalLinkNotFound()),
      Story.query(PersonalLinkRsvps, { code: "not a code" }),
      Story.rejected(new PersonalLinkNotFound()),
    ),
  );

  it.effect("surfaces the RSVP store's failure", () => {
    const failing = weddingStory({
      book: Layer.succeed(RsvpBookStore, {
        record: () => Effect.void,
        invitation: () => Effect.fail(new RsvpBookUnavailable()),
        current: Effect.fail(new RsvpBookUnavailable()),
      }),
    });
    return failing(
      ...santosCreated,
      Story.query(PersonalLinkRsvps, { code: santosCode }),
      Story.rejected(new RsvpBookUnavailable()),
      Story.query(Rsvps, {}),
      Story.rejected(new RsvpBookUnavailable()),
      Story.query(RsvpHistory, { invitationId: santos.id }),
      Story.rejected(new RsvpBookUnavailable()),
    );
  });
});

it.describe("Rsvps", () => {
  it.effect("lists every Guest's current RSVP with headcounts, counting Guests with no RSVP yet", () =>
    story(
      ...santosCreated,
      ...cruzCreated,
      Story.clock("2027-02-01T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Vegetarian"), answer(jose, true)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true, "Vegetarian"), answer(jose, true)] })),
      Story.clock("2027-02-02T10:00:00Z"),
      Story.when(submit([answer(maria, true, "Vegan"), answer(jose, false)])),
      Story.then(santos, new RsvpSubmitted({ answers: [answer(maria, true, "Vegan"), answer(jose, false)] })),
      Story.query(Rsvps, {}, {
        guests: [
          { invitationId: cruz.id, label: "Ana Cruz", guestId: ana, name: "Ana Cruz", rsvp: null },
          {
            invitationId: santos.id,
            label: "The Santos family",
            guestId: maria,
            name: "Maria Santos",
            rsvp: { attending: true, dietaryNotes: "Vegan", submittedAt: DateTime.makeUnsafe("2027-02-02T10:00:00Z") },
          },
          {
            invitationId: santos.id,
            label: "The Santos family",
            guestId: jose,
            name: "Jose Santos",
            rsvp: { attending: false, dietaryNotes: "", submittedAt: DateTime.makeUnsafe("2027-02-02T10:00:00Z") },
          },
        ],
        headcounts: { attending: 1, declined: 1, noRsvp: 1 },
        openPlusOneSlots: 0,
      }),
    ),
  );

  it.effect("starts with no RSVP from anyone", () =>
    story(
      ...santosCreated,
      Story.query(Rsvps, {}, (result) =>
        expect(result.headcounts).toEqual({ attending: 0, declined: 0, noRsvp: 2 }),
      ),
    ),
  );
});

it.describe("RsvpHistory", () => {
  it.effect("refuses an Invitation that doesn't exist", () =>
    story(
      asCouple,
      Story.query(RsvpHistory, { invitationId: santos.id }),
      Story.rejected(new InvitationNotFound({ invitationId: santos.id })),
    ),
  );

  it.effect("shows an Invitation with no submissions yet", () =>
    story(
      ...santosCreated,
      Story.query(RsvpHistory, { invitationId: santos.id }, (result) =>
        expect(result).toMatchObject({ label: "The Santos family", submissions: [], messages: [] }),
      ),
    ),
  );
});
