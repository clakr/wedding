import { Story } from "@alchemy.run/domain/Story";
import { expect, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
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
import {
  InvitationDirectoryStore,
  InvitationDirectoryUnavailable,
  MemoryInvitationDirectoryStore,
} from "../src/invitation/invitation-directory-store.ts";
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
          link: { _tag: "Active", code: santosCode },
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

  it.effect("trims the label and Guest names", () => {
    const cruz = Invitation.ref(InvitationId.make("inv-cruz"));
    const cruzCode = PersonalLinkCode.make("CCCCCCCCCCCCCCCCCCCCCC");
    return story(
      asCouple,
      Story.when(
        Schema.decodeUnknownSync(CreateInvitation)({
          _tag: "CreateInvitation",
          invitationId: cruz.id,
          label: "  Ana Cruz  ",
          guests: ["  Ana Cruz  "],
          code: cruzCode,
        }),
      ),
      Story.then(
        cruz,
        new InvitationCreated({
          label: "Ana Cruz",
          guests: [{ guestId: GuestId.make("inv-cruz.1"), name: "Ana Cruz" }],
          code: cruzCode,
        }),
      ),
      Story.then(PersonalLink.ref(cruzCode), new PersonalLinkIssued({ invitationId: cruz.id })),
      Story.query(Invitations, {}, (rows) =>
        expect(rows).toMatchObject([{ invitationId: cruz.id, label: "Ana Cruz", guests: ["Ana Cruz"] }]),
      ),
    );
  });

  it.effect("returns the first result when the same command id is sent again", () => {
    const commandId = "create-santos";
    const command = new CreateInvitation({
      invitationId: santos.id,
      label: "The Santos family",
      guests: ["Maria Santos", "Jose Santos"],
      code: santosCode,
    });
    return story(
      asCouple,
      Story.when(command, { commandId }),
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
      Story.when(command, { commandId }),
      Story.then(santos),
      Story.query(Invitations, {}, (rows) => expect(rows).toHaveLength(1)),
    );
  });

  it.effect("refuses a second create for the same Invitation under another command id", () => {
    const fields = {
      invitationId: santos.id,
      label: "The Santos family",
      guests: ["Maria Santos"],
      code: santosCode,
    };
    return story(
      asCouple,
      Story.when(new CreateInvitation(fields), { commandId: "create-santos-1" }),
      Story.then(
        santos,
        new InvitationCreated({
          label: "The Santos family",
          guests: [{ guestId: GuestId.make("inv-santos.1"), name: "Maria Santos" }],
          code: santosCode,
        }),
      ),
      Story.then(PersonalLink.ref(santosCode), new PersonalLinkIssued({ invitationId: santos.id })),
      Story.when(new CreateInvitation(fields), { commandId: "create-santos-2" }),
      Story.rejected(new InvitationAlreadyExists({ invitationId: santos.id })),
      Story.query(Invitations, {}, (rows) => expect(rows).toHaveLength(1)),
    );
  });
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

  it.effect("surfaces the directory store's failure", () => {
    const failing = Story.make(Wedding, {
      layer: WeddingHandlers.pipe(
        Layer.provide(
          Layer.succeed(InvitationDirectoryStore, {
            put: () => Effect.void,
            setLink: () => Effect.void,
            list: Effect.fail(new InvitationDirectoryUnavailable()),
            findByCode: () => Effect.fail(new InvitationDirectoryUnavailable()),
          }),
        ),
      ),
    });
    return failing(
      asCouple,
      Story.query(Invitations, {}),
      Story.rejected(new InvitationDirectoryUnavailable()),
    );
  });
});

it.describe("CreateInvitation input", () => {
  const decode = Schema.decodeUnknownSync(CreateInvitation);
  const valid = {
    _tag: "CreateInvitation" as const,
    invitationId: InvitationId.make("inv-a"),
    label: "Ana Cruz",
    guests: ["Ana Cruz"],
    code: "AAAAAAAAAAAAAAAAAAAAAA",
  };

  it.each([
    { case: "a blank label", input: { ...valid, label: "   " } },
    { case: "no Guests", input: { ...valid, guests: [] } },
    { case: "a blank Guest name", input: { ...valid, guests: ["Ana Cruz", "  "] } },
    { case: "a code that isn't 22 URL-safe characters", input: { ...valid, code: "AAAA+AAAAAAAAAAAAAAAAA" } },
  ])("refuses $case", ({ input }) => {
    expect(() => decode(input)).toThrow();
  });

  it("accepts a valid Invitation", () => {
    expect(() => decode(valid)).not.toThrow();
  });

  it("trims the label and Guest names", () => {
    const command = decode({ ...valid, label: "  Ana Cruz  ", guests: ["  Ana Cruz  ", " Ben Reyes "] });
    expect(command.label).toBe("Ana Cruz");
    expect(command.guests).toEqual(["Ana Cruz", "Ben Reyes"]);
  });
});
