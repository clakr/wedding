import { AdminApi } from "@wedding/domain/admin-api.api";
import type { GuestId, InvitationGuests } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { InvitationLabel } from "@wedding/domain/invitation/invitation-label";
import {
  newPersonalLinkCode,
  type PersonalLinkCode,
} from "@wedding/domain/personal-link/personal-link-code";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as ManagedRuntime from "effect/ManagedRuntime";

type Runtime = ManagedRuntime.ManagedRuntime<
  typeof AdminApi.Client.Identifier | SecureRandom.SecureRandom,
  never
>;

let runtime: Runtime | undefined;

/** The admin's Api client, over the admin Worker's `/api`, which forwards to the server. */
const getRuntime = (): Runtime =>
  (runtime ??= ManagedRuntime.make(
    Layer.mergeAll(
      AdminApi.layerClientHttp(new URL("/api", window.location.origin).href).pipe(
        Layer.provide(FetchHttpClient.layer),
      ),
      SecureRandom.layerWebCrypto,
    ),
  ));

export const listInvitations = () =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      return yield* api.Invitations({});
    }),
  );

export const listRsvps = () =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      return yield* api.Rsvps({});
    }),
  );

export const rsvpHistory = (invitationId: typeof InvitationId.Type) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      return yield* api.RsvpHistory({ invitationId });
    }),
  );

export interface NewInvitationIdentity {
  readonly invitationId: typeof InvitationId.Type;
  readonly code: PersonalLinkCode;
}

/** The Invitation's id and Personal link code, made once so retries keep them. */
export const newInvitationIdentity = (): Promise<NewInvitationIdentity> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const random = yield* SecureRandom.SecureRandom;
      return {
        invitationId: InvitationId.make(yield* random.uuidV4()),
        code: yield* newPersonalLinkCode,
      };
    }),
  );

/** A fresh idempotency key for one set of Invitation details. */
export const newCommandId = (): Promise<string> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const random = yield* SecureRandom.SecureRandom;
      return yield* random.uuidV4();
    }),
  );

export interface NewInvitation extends NewInvitationIdentity {
  readonly commandId: string;
  readonly label: typeof InvitationLabel.Type;
  readonly guests: typeof InvitationGuests.Type;
}

type AdminClient = typeof AdminApi.Client.Service;

const listedAfter = (
  api: AdminClient,
  commits: NonNullable<Parameters<AdminClient["Invitations"]>[1]>["atLeast"],
) =>
  api.Invitations({}, { atLeast: commits }).pipe(
    Effect.as({ listed: true }),
    Effect.catch(() => Effect.succeed({ listed: false })),
  );

export interface CreatedInvitation {
  /** Whether the Invitations list already showed it when the command answered. */
  readonly listed: boolean;
}

export const createInvitation = (input: NewInvitation): Promise<CreatedInvitation> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      const receipt = yield* api.CreateInvitation(
        {
          invitationId: input.invitationId,
          label: input.label,
          guests: input.guests,
          code: input.code,
        },
        { commandId: input.commandId },
      );
      return yield* listedAfter(api, receipt.commits);
    }),
  );

export interface PersonalLinkChange {
  readonly invitationId: typeof InvitationId.Type;
  readonly commandId: string;
}

export interface LinkChanged {
  readonly listed: boolean;
}

export const cancelPersonalLink = (input: PersonalLinkChange): Promise<LinkChanged> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      const receipt = yield* api.CancelPersonalLink(
        { invitationId: input.invitationId },
        { commandId: input.commandId },
      );
      return yield* listedAfter(api, receipt.commits);
    }),
  );

export interface Reissue extends PersonalLinkChange {
  readonly code: PersonalLinkCode;
}

export const newReissue = (invitationId: typeof InvitationId.Type): Promise<Reissue> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const random = yield* SecureRandom.SecureRandom;
      return { invitationId, code: yield* newPersonalLinkCode, commandId: yield* random.uuidV4() };
    }),
  );

export const invitationDetails = (invitationId: typeof InvitationId.Type) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      return yield* api.InvitationDetails({ invitationId });
    }),
  );

export interface GuestsChange {
  readonly invitationId: typeof InvitationId.Type;
  readonly commandId: string;
}

const once = (commandId: string) => ({ commandId });

export const allowPlusOneSlot = ({ invitationId, commandId }: GuestsChange) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      yield* api.AllowPlusOneSlot({ invitationId }, once(commandId));
    }),
  );

export const withdrawPlusOneSlot = ({ invitationId, commandId }: GuestsChange) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      yield* api.WithdrawPlusOneSlot({ invitationId }, once(commandId));
    }),
  );

export const addGuest = ({ invitationId, commandId, name }: GuestsChange & { readonly name: string }) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      yield* api.AddGuest({ invitationId, name }, once(commandId));
    }),
  );

export const renameGuest = ({
  invitationId,
  commandId,
  guestId,
  name,
}: GuestsChange & { readonly guestId: GuestId; readonly name: string }) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      yield* api.RenameGuest({ invitationId, guestId, name }, once(commandId));
    }),
  );

export const removeGuest = ({ invitationId, commandId, guestId }: GuestsChange & { readonly guestId: GuestId }) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      yield* api.RemoveGuest({ invitationId, guestId }, once(commandId));
    }),
  );

export const reissuePersonalLink = (input: Reissue): Promise<LinkChanged> =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      const receipt = yield* api.ReissuePersonalLink(
        { invitationId: input.invitationId, code: input.code },
        { commandId: input.commandId },
      );
      return yield* listedAfter(api, receipt.commits);
    }),
  );
