import { AdminApi } from "@wedding/domain/admin-api.api";
import type { InvitationGuests } from "@wedding/domain/invitation/guest";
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
      // The command is committed: a wait that fails only means the row may arrive later.
      return yield* api.Invitations({}, { atLeast: receipt.commits }).pipe(
        Effect.as({ listed: true }),
        Effect.catch(() => Effect.succeed({ listed: false })),
      );
    }),
  );
