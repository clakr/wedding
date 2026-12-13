import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as SchemaTransformation from "effect/SchemaTransformation";
import { PersonalLinkCode } from "../personal-link/personal-link-code.ts";
import { PersonalLinkNotFound } from "../personal-link/personal-link-not-found.rejection.ts";
import type { RsvpAnswer } from "../rsvp/rsvp-answer.ts";
import { isRsvpOpen } from "../rsvp/rsvp-deadline.ts";
import { AddGuest, GuestAdded } from "./add-guest.command.ts";
import { AllowPlusOneSlot, PlusOneSlotAllowed } from "./allow-plus-one-slot.command.ts";
import { CancelPersonalLink, PersonalLinkCancelled } from "./cancel-personal-link.command.ts";
import { InvitationCreated } from "./create-invitation.command.ts";
import {
  type GuestId,
  guestIdFor,
  guestNumber,
  INVITATION_CAPACITY,
  InvitationGuest,
} from "./guest.ts";
import { GuestNotFound } from "./guest-not-found.rejection.ts";
import { InvitationId } from "./invitation.id.ts";
import { InvitationFull } from "./invitation-full.rejection.ts";
import { InvitationLabel } from "./invitation-label.ts";
import { InvitationNotFound } from "./invitation-not-found.rejection.ts";
import { PersonalLinkReissued } from "./reissue-personal-link.command.ts";
import { GuestRemoved, LastGuestOnInvitation, RemoveGuest } from "./remove-guest.command.ts";
import { GuestRenamed, RenameGuest } from "./rename-guest.command.ts";
import {
  MessageToTheCoupleSent,
  PlusOneNamed,
  PlusOneRenamed,
  RsvpDeadlinePassed,
  RsvpGuestsMismatch,
  RsvpSubmitted,
  SubmitRsvp,
} from "./submit-rsvp.command.ts";
import {
  NoOpenPlusOneSlot,
  PlusOneSlotWithdrawn,
  WithdrawPlusOneSlot,
} from "./withdraw-plus-one-slot.command.ts";

const createdFields = {
  label: InvitationLabel,
  guests: Schema.Array(InvitationGuest),
  code: Schema.NullOr(PersonalLinkCode),
  openPlusOneSlots: Schema.Int.pipe(Schema.withDecodingDefaultKey(Effect.succeed(0))),
};

const CreatedState = Schema.TaggedStruct("Created", { ...createdFields, nextGuestNumber: Schema.Int });

const StoredCreatedState = Schema.TaggedStruct("Created", {
  ...createdFields,
  nextGuestNumber: Schema.optionalKey(Schema.Int),
}).pipe(
  Schema.decodeTo(
    Schema.toType(CreatedState),
    SchemaTransformation.transform({
      decode: (stored) => ({
        ...stored,
        nextGuestNumber:
          stored.nextGuestNumber ?? Math.max(1, ...stored.guests.map((guest) => guestNumber(guest.guestId) + 1)),
      }),
      encode: (state) => state,
    }),
  ),
);

export const InvitationState = Schema.Union([Schema.TaggedStruct("NotCreated", {}), StoredCreatedState]);
type Created = typeof CreatedState.Type;

const isFull = (invitation: Created) => invitation.guests.length + invitation.openPlusOneSlots >= INVITATION_CAPACITY;

const hasGuest = (invitation: Created, guestId: GuestId) => invitation.guests.some((guest) => guest.guestId === guestId);

const asRecorded = (answer: RsvpAnswer): RsvpAnswer => (answer.attending ? answer : { ...answer, dietaryNotes: "" });

const answerPerGuest = (
  guests: ReadonlyArray<InvitationGuest>,
  answers: ReadonlyArray<RsvpAnswer>,
): Option.Option<ReadonlyArray<RsvpAnswer>> => {
  if (answers.length !== guests.length) return Option.none();
  const ordered: Array<RsvpAnswer> = [];
  for (const guest of guests) {
    const matching = answers.filter((answer) => answer.guestId === guest.guestId);
    const answer = matching[0];
    if (matching.length !== 1 || answer === undefined) return Option.none();
    ordered.push(asRecorded(answer));
  }
  return Option.some(ordered);
};

const plusOneRenames = (
  guests: ReadonlyArray<InvitationGuest>,
  names: ReadonlyArray<{ readonly guestId: GuestId; readonly name: string }>,
): Option.Option<ReadonlyArray<PlusOneRenamed>> => {
  const renamed: Array<PlusOneRenamed> = [];
  const seen = new Set<GuestId>();
  for (const { guestId, name } of names) {
    const guest = guests.find((candidate) => candidate.guestId === guestId && candidate.plusOne);
    if (guest === undefined || seen.has(guestId)) return Option.none();
    seen.add(guestId);
    if (guest.name !== name) renamed.push(new PlusOneRenamed({ guestId, name }));
  }
  return Option.some(renamed);
};

const renamed = (invitation: Created, guestId: GuestId, name: string): Created => ({
  ...invitation,
  guests: invitation.guests.map((guest) => (guest.guestId === guestId ? { ...guest, name } : guest)),
});

export class Invitation extends Domain.Aggregate(
  "Invitation",
  {
    id: InvitationId,
    state: InvitationState,
    initial: { _tag: "NotCreated" },
    invariants: {
      holdsAtMostItsCapacity: (s) =>
        s._tag !== "Created" || s.guests.length + s.openPlusOneSlots <= INVITATION_CAPACITY,
      keepsAGuest: (s) => s._tag !== "Created" || s.guests.length > 0,
    },
    commands: [
      CancelPersonalLink,
      SubmitRsvp,
      AllowPlusOneSlot,
      WithdrawPlusOneSlot,
      AddGuest,
      RenameGuest,
      RemoveGuest,
    ],
    keyOf: (cmd) => cmd.invitationId,
    events: [InvitationCreated, PersonalLinkReissued],
    decide: {
      CancelPersonalLink: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (invitation.code === null) return [];
        return [new PersonalLinkCancelled({ code: invitation.code })];
      },
      SubmitRsvp: (invitation, cmd, { now }) => {
        if (invitation._tag !== "Created" || invitation.code !== cmd.code) return new PersonalLinkNotFound();
        if (!isRsvpOpen(now)) return new RsvpDeadlinePassed();
        const answers = answerPerGuest(invitation.guests, cmd.answers);
        const renames = plusOneRenames(invitation.guests, cmd.plusOneNames);
        if (Option.isNone(answers) || Option.isNone(renames)) return new RsvpGuestsMismatch();
        if (cmd.newPlusOnes.length > invitation.openPlusOneSlots) return new RsvpGuestsMismatch();
        const first = invitation.nextGuestNumber;
        const named = cmd.newPlusOnes.map(
          (plusOne, index) =>
            new PlusOneNamed({
              guest: { guestId: guestIdFor(cmd.invitationId, first + index), name: plusOne.name },
              openPlusOneSlots: invitation.openPlusOneSlots - index - 1,
            }),
        );
        const plusOneAnswers = cmd.newPlusOnes.map((plusOne, index) =>
          asRecorded({
            guestId: guestIdFor(cmd.invitationId, first + index),
            attending: plusOne.attending,
            dietaryNotes: plusOne.dietaryNotes,
          }),
        );
        const submitted = new RsvpSubmitted({ answers: [...answers.value, ...plusOneAnswers] });
        const message = cmd.message === "" ? [] : [new MessageToTheCoupleSent({ message: cmd.message })];
        return [...named, ...renames.value, submitted, ...message];
      },
      AllowPlusOneSlot: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (isFull(invitation)) return new InvitationFull();
        return [new PlusOneSlotAllowed({ openPlusOneSlots: invitation.openPlusOneSlots + 1 })];
      },
      WithdrawPlusOneSlot: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (invitation.openPlusOneSlots === 0) return new NoOpenPlusOneSlot();
        return [new PlusOneSlotWithdrawn({ openPlusOneSlots: invitation.openPlusOneSlots - 1 })];
      },
      AddGuest: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (isFull(invitation)) return new InvitationFull();
        return [
          new GuestAdded({
            guest: { guestId: guestIdFor(cmd.invitationId, invitation.nextGuestNumber), name: cmd.name },
          }),
        ];
      },
      RenameGuest: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        const guest = invitation.guests.find((candidate) => candidate.guestId === cmd.guestId);
        if (guest === undefined) return new GuestNotFound({ guestId: cmd.guestId });
        if (guest.name === cmd.name) return [];
        return [new GuestRenamed({ guestId: cmd.guestId, name: cmd.name })];
      },
      RemoveGuest: (invitation, cmd) => {
        if (invitation._tag !== "Created") return new InvitationNotFound({ invitationId: cmd.invitationId });
        if (!hasGuest(invitation, cmd.guestId)) return new GuestNotFound({ guestId: cmd.guestId });
        if (invitation.guests.length === 1) return new LastGuestOnInvitation();
        return [new GuestRemoved({ guestId: cmd.guestId })];
      },
    },
    evolve: {
      InvitationCreated: (_, e) => ({
        _tag: "Created" as const,
        label: e.label,
        guests: e.guests.map((guest) => ({ ...guest, plusOne: false })),
        code: e.code,
        openPlusOneSlots: 0,
        nextGuestNumber: e.guests.length + 1,
      }),
      PersonalLinkCancelled: (s) => (s._tag === "Created" ? { ...s, code: null } : s),
      PersonalLinkReissued: (s, e) => (s._tag === "Created" ? { ...s, code: e.code } : s),
      RsvpSubmitted: (s) => s,
      MessageToTheCoupleSent: (s) => s,
      PlusOneSlotAllowed: (s, e) => (s._tag === "Created" ? { ...s, openPlusOneSlots: e.openPlusOneSlots } : s),
      PlusOneSlotWithdrawn: (s, e) => (s._tag === "Created" ? { ...s, openPlusOneSlots: e.openPlusOneSlots } : s),
      PlusOneNamed: (s, e) =>
        s._tag === "Created"
          ? {
              ...s,
              guests: [...s.guests, { ...e.guest, plusOne: true }],
              openPlusOneSlots: e.openPlusOneSlots,
              nextGuestNumber: guestNumber(e.guest.guestId) + 1,
            }
          : s,
      GuestAdded: (s, e) =>
        s._tag === "Created"
          ? {
              ...s,
              guests: [...s.guests, { ...e.guest, plusOne: false }],
              nextGuestNumber: guestNumber(e.guest.guestId) + 1,
            }
          : s,
      PlusOneRenamed: (s, e) => (s._tag === "Created" ? renamed(s, e.guestId, e.name) : s),
      GuestRenamed: (s, e) => (s._tag === "Created" ? renamed(s, e.guestId, e.name) : s),
      GuestRemoved: (s, e) =>
        s._tag === "Created"
          ? {
              ...s,
              guests: s.guests.filter((guest) => guest.guestId !== e.guestId),
            }
          : s,
    },
  },
  {
    description:
      "One Invitation the couple sends: its Guests, its open Plus-one slots, the next Guest number, and its current Personal link code.",
  },
) {}
