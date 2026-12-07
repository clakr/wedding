import { AdminApi } from "@wedding/domain/admin-api.api";
import type { InvitationGuests } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import type { InvitationLabel } from "@wedding/domain/invitation/invitation-label";
import { newPersonalLinkCode } from "@wedding/domain/personal-link/personal-link-code";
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

/** The last write this tab made, so the next list includes it. */
type QueryOptions = NonNullable<Parameters<(typeof AdminApi.Client.Service)["Invitations"]>[1]>;
type WrittenReceipts = QueryOptions["atLeast"];

let lastWrite: WrittenReceipts;

export const listInvitations = () =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      return yield* api.Invitations({}, lastWrite === undefined ? {} : { atLeast: lastWrite });
    }),
  );

export interface NewInvitation {
  readonly label: typeof InvitationLabel.Type;
  readonly guests: typeof InvitationGuests.Type;
}

export const createInvitation = (input: NewInvitation) =>
  getRuntime().runPromise(
    Effect.gen(function* () {
      const api = yield* AdminApi.Client;
      const random = yield* SecureRandom.SecureRandom;
      const receipt = yield* api.CreateInvitation({
        invitationId: InvitationId.make(yield* random.uuidV4()),
        label: input.label,
        guests: input.guests,
        code: yield* newPersonalLinkCode,
      });
      lastWrite = receipt.commits;
    }),
  );
