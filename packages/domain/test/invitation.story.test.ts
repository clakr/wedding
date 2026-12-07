import { Story } from "@alchemy.run/domain/Story";
import { expect, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Layer from "effect/Layer";
import { CurrentCouple } from "../src/current-couple.context.ts";
import {
  CreateInvitation,
  InvitationAlreadyExists,
  InvitationCreated,
  PersonalLinkCodeTaken,
  PersonalLinkIssued,
} from "../src/invitation/create-invitation.command.ts";
import { Invitation } from "../src/invitation/invitation.aggregate.ts";
import { GuestId } from "../src/invitation/guest.ts";
import { InvitationId } from "../src/invitation/invitation.id.ts";
import { Invitations } from "../src/invitation/invitations.query.ts";
import { MemoryInvitationDirectoryStore } from "../src/invitation/invitation-directory-store.ts";
import { PersonalLink } from "../src/personal-link/personal-link.aggregate.ts";
import { PersonalLinkCode } from "../src/personal-link/personal-link-code.ts";
import { Wedding, WeddingHandlers } from "../src/wedding.model.ts";

const story = Story.make(Wedding, {
  layer: WeddingHandlers.pipe(Layer.provide(MemoryInvitationDirectoryStore)),
});
const asCouple = Story.provide(CurrentCouple, { email: "couple@example.test" });

const santos = Invitation.ref(InvitationId.make("inv-santos"));
const santosCode = PersonalLinkCode.make("AAAAAAAAAAAAAAAAAAAAAA");

it.describe("CreateInvitation", () => {
  it.effect("creates an Invitation with its named Guests and claims its Personal link code", () =>
    story(
      asCouple,
      Story.clock("2027-01-10T04:00:00Z"),
      Story.when(
        new CreateInvitation({
          invitationId: santos.id,
          label: "The Santos family",
          guests: ["Maria Santos", "Jose Santos"],
          code: santosCode,
        }),
      ),
      Story.then(
        santos,
        new InvitationCreated({
          label: "The Santos family",
          guests: [
            { guestId: GuestId.make("inv-santos.1"), name: "Maria Santos" },
            { guestId: GuestId.make("inv-santos.2"), name: "Jose Santos" },
          ],
          code: santosCode,
        }),
      ),
      Story.then(PersonalLink.ref(santosCode), new PersonalLinkIssued({ invitationId: santos.id })),
      Story.query(Invitations, {}, [
        {
          invitationId: santos.id,
          label: "The Santos family",
          guests: ["Maria Santos", "Jose Santos"],
          code: santosCode,
          createdAt: DateTime.makeUnsafe("2027-01-10T04:00:00Z"),
        },
      ]),
    ),
  );

  it.effect("refuses a Personal link code another Invitation already has", () =>
    story(
      Story.given(PersonalLink.ref(santosCode), new PersonalLinkIssued({ invitationId: santos.id })),
      asCouple,
      Story.when(
        new CreateInvitation({
          invitationId: InvitationId.make("inv-cruz"),
          label: "Ana Cruz",
          guests: ["Ana Cruz"],
          code: santosCode,
        }),
      ),
      Story.rejected(new PersonalLinkCodeTaken({ code: santosCode })),
    ),
  );

  it.effect("refuses to create the same Invitation twice", () =>
    story(
      Story.given(
        santos,
        new InvitationCreated({
          label: "The Santos family",
          guests: [{ guestId: GuestId.make("inv-santos.1"), name: "Maria Santos" }],
          code: santosCode,
        }),
      ),
      asCouple,
      Story.when(
        new CreateInvitation({
          invitationId: santos.id,
          label: "The Santos family",
          guests: ["Maria Santos"],
          code: PersonalLinkCode.make("BBBBBBBBBBBBBBBBBBBBBB"),
        }),
      ),
      Story.rejected(new InvitationAlreadyExists({ invitationId: santos.id })),
    ),
  );
});

const create = (id: string, label: string, code: string) =>
  Story.when(
    new CreateInvitation({
      invitationId: InvitationId.make(id),
      label,
      guests: [label],
      code: PersonalLinkCode.make(code),
    }),
  );

const created = (id: string, label: string, code: string) => [
  Story.then(
    Invitation.ref(InvitationId.make(id)),
    new InvitationCreated({
      label,
      guests: [{ guestId: GuestId.make(`${id}.1`), name: label }],
      code: PersonalLinkCode.make(code),
    }),
  ),
  Story.then(
    PersonalLink.ref(PersonalLinkCode.make(code)),
    new PersonalLinkIssued({ invitationId: InvitationId.make(id) }),
  ),
];

it.describe("Invitations", () => {
  it.effect("lists the newest Invitation first", () =>
    story(
      asCouple,
      Story.clock("2027-01-10T04:00:00Z"),
      create("inv-a", "Ana Cruz", "AAAAAAAAAAAAAAAAAAAAAA"),
      ...created("inv-a", "Ana Cruz", "AAAAAAAAAAAAAAAAAAAAAA"),
      Story.clock("2027-01-11T04:00:00Z"),
      create("inv-b", "Ben Reyes", "BBBBBBBBBBBBBBBBBBBBBB"),
      ...created("inv-b", "Ben Reyes", "BBBBBBBBBBBBBBBBBBBBBB"),
      Story.query(Invitations, {}, (rows) =>
        expect(rows.map((row) => row.label)).toEqual(["Ben Reyes", "Ana Cruz"]),
      ),
    ),
  );
});

it.describe("CreateInvitation input", () => {
  const valid = {
    invitationId: InvitationId.make("inv-a"),
    label: "Ana Cruz",
    guests: ["Ana Cruz"] as const,
    code: "AAAAAAAAAAAAAAAAAAAAAA",
  };

  it.each([
    { case: "a blank label", input: { ...valid, label: "" } },
    { case: "an untrimmed label", input: { ...valid, label: " Ana Cruz" } },
    { case: "no Guests", input: { ...valid, guests: [] } },
    { case: "a blank Guest name", input: { ...valid, guests: ["Ana Cruz", ""] } },
    { case: "a code that isn't 22 URL-safe characters", input: { ...valid, code: "AAAA+AAAAAAAAAAAAAAAAA" } },
  ])("refuses $case", ({ input }) => {
    expect(() => new CreateInvitation(input as never)).toThrow();
  });

  it("accepts a valid Invitation", () => {
    expect(() => new CreateInvitation({ ...valid, code: PersonalLinkCode.make(valid.code) })).not.toThrow();
  });
});
