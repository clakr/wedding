import { Story } from "@alchemy.run/domain/Story";
import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { CurrentCouple } from "../src/current-couple.context.ts";
import {
  CreateInvitation,
  InvitationCreated,
  PersonalLinkCodeTaken,
  PersonalLinkIssued,
} from "../src/invitation/create-invitation.command.ts";
import {
  PersonalLinkReissued,
  ReissuePersonalLink,
} from "../src/invitation/reissue-personal-link.command.ts";
import {
  CancelPersonalLink,
  PersonalLinkCancelled,
} from "../src/invitation/cancel-personal-link.command.ts";
import { GuestId } from "../src/invitation/guest.ts";
import { InvitationNotFound } from "../src/invitation/invitation-not-found.rejection.ts";
import { Invitations } from "../src/invitation/invitations.query.ts";
import { Invitation } from "../src/invitation/invitation.aggregate.ts";
import { InvitationId } from "../src/invitation/invitation.id.ts";
import {
  InvitationDirectoryStore,
  InvitationDirectoryUnavailable,
  MemoryInvitationDirectoryStore,
} from "../src/invitation/invitation-directory-store.ts";
import { PersonalLink } from "../src/personal-link/personal-link.aggregate.ts";
import { PersonalLinkCode } from "../src/personal-link/personal-link-code.ts";
import {
  PersonalLinkInvitation,
  PersonalLinkNotFound,
} from "../src/personal-link/personal-link-invitation.query.ts";
import { Wedding, WeddingHandlers } from "../src/wedding.model.ts";

const story = Story.make(Wedding, {
  layer: WeddingHandlers.pipe(Layer.provide(MemoryInvitationDirectoryStore)),
});
const asCouple = Story.provide(CurrentCouple, { email: "couple@example.test" });

const santos = Invitation.ref(InvitationId.make("inv-santos"));
const santosCode = PersonalLinkCode.make("AAAAAAAAAAAAAAAAAAAAAA");

/** The couple creates the Santos Invitation, and every event it records is accounted for. */
const santosCreated = [
  asCouple,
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
] as const;

const opensSantos = (code: PersonalLinkCode) =>
  Story.query(PersonalLinkInvitation, { code }, (result) =>
    expect(result).toEqual({ invitationId: santos.id, guests: ["Maria Santos", "Jose Santos"] }),
  );

const notFound = (code: string) => [
  Story.query(PersonalLinkInvitation, { code }),
  Story.rejected(new PersonalLinkNotFound()),
] as const;

it.describe("PersonalLinkInvitation", () => {
  it.effect("opens the Invitation whose current code it is, with its Guest names", () =>
    story(...santosCreated, opensSantos(santosCode)),
  );

  it.effect("finds nothing for a code no Invitation has", () =>
    story(...santosCreated, ...notFound("BBBBBBBBBBBBBBBBBBBBBB")),
  );

  it.effect("finds nothing for something that isn't a code", () =>
    story(...santosCreated, ...notFound("not a code")),
  );

  it.effect("surfaces the directory store's failure instead of saying the link is wrong", () => {
    const failing = Story.make(Wedding, {
      layer: WeddingHandlers.pipe(
        Layer.provide(
          Layer.succeed(InvitationDirectoryStore, {
            put: () => Effect.void,
            setCode: () => Effect.void,
            list: Effect.fail(new InvitationDirectoryUnavailable()),
            findByCode: () => Effect.fail(new InvitationDirectoryUnavailable()),
          }),
        ),
      ),
    });
    return failing(
      Story.query(PersonalLinkInvitation, { code: santosCode }),
      Story.rejected(new InvitationDirectoryUnavailable()),
    );
  });
});

it.describe("CancelPersonalLink", () => {
  it.effect("cancels the current code, so it opens nothing, even for a device that already used it", () =>
    story(
      ...santosCreated,
      opensSantos(santosCode),
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos, new PersonalLinkCancelled({ code: santosCode })),
      ...notFound(santosCode),
      Story.query(Invitations, {}, (rows) =>
        expect(rows).toMatchObject([{ invitationId: santos.id, label: "The Santos family", code: null }]),
      ),
    ),
  );

  it.effect("does nothing when the link is already cancelled", () =>
    story(
      ...santosCreated,
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos, new PersonalLinkCancelled({ code: santosCode })),
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos),
      ...notFound(santosCode),
    ),
  );

  it.effect("refuses an Invitation that doesn't exist", () =>
    story(
      asCouple,
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.rejected(new InvitationNotFound({ invitationId: santos.id })),
    ),
  );
});

it.describe("ReissuePersonalLink", () => {
  const newCode = PersonalLinkCode.make("NNNNNNNNNNNNNNNNNNNNNN");
  const reissued = [
    Story.then(santos, new PersonalLinkReissued({ code: newCode })),
    Story.then(PersonalLink.ref(newCode), new PersonalLinkIssued({ invitationId: santos.id })),
  ] as const;

  it.effect("gives the Invitation a new code that opens it, and the old code opens nothing", () =>
    story(
      ...santosCreated,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: newCode })),
      ...reissued,
      opensSantos(newCode),
      ...notFound(santosCode),
      Story.query(Invitations, {}, (rows) =>
        expect(rows).toMatchObject([{ invitationId: santos.id, code: newCode }]),
      ),
    ),
  );

  it.effect("gives a cancelled link a new code", () =>
    story(
      ...santosCreated,
      Story.when(new CancelPersonalLink({ invitationId: santos.id })),
      Story.then(santos, new PersonalLinkCancelled({ code: santosCode })),
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: newCode })),
      ...reissued,
      opensSantos(newCode),
      ...notFound(santosCode),
    ),
  );

  it.effect("leaves every older code opening nothing after a second reissue", () => {
    const thirdCode = PersonalLinkCode.make("TTTTTTTTTTTTTTTTTTTTTT");
    return story(
      ...santosCreated,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: newCode })),
      ...reissued,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: thirdCode })),
      Story.then(santos, new PersonalLinkReissued({ code: thirdCode })),
      Story.then(PersonalLink.ref(thirdCode), new PersonalLinkIssued({ invitationId: santos.id })),
      opensSantos(thirdCode),
      ...notFound(newCode),
      ...notFound(santosCode),
    );
  });

  it.effect("refuses a code that was ever issued, so codes never repeat", () =>
    story(
      ...santosCreated,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: santosCode })),
      Story.rejected(new PersonalLinkCodeTaken({ code: santosCode })),
      opensSantos(santosCode),
    ),
  );

  it.effect("refuses an Invitation that doesn't exist", () =>
    story(
      asCouple,
      Story.when(new ReissuePersonalLink({ invitationId: santos.id, code: newCode })),
      Story.rejected(new InvitationNotFound({ invitationId: santos.id })),
      ...notFound(newCode),
    ),
  );

  it.effect("returns the first result when the same command id is sent again", () => {
    const command = new ReissuePersonalLink({ invitationId: santos.id, code: newCode });
    return story(
      ...santosCreated,
      Story.when(command, { commandId: "reissue-santos" }),
      ...reissued,
      Story.when(command, { commandId: "reissue-santos" }),
      Story.then(santos),
      opensSantos(newCode),
    );
  });
});
