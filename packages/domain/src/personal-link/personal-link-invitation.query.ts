import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { GuestName } from "../invitation/guest.ts";
import { InvitationId } from "../invitation/invitation.id.ts";
import { InvitationDirectory } from "../invitation/invitation-directory.projection.ts";
import {
  InvitationDirectoryStore,
  InvitationDirectoryUnavailable,
} from "../invitation/invitation-directory-store.ts";
import { PersonalLinkCode } from "./personal-link-code.ts";

/** No Invitation opens with this code. It never says whether the code was unknown, cancelled or replaced. */
export class PersonalLinkNotFound extends Domain.Rejection(
  "PersonalLinkNotFound",
  {},
  { httpApiStatus: 404, description: "No Invitation opens with this Personal link code." },
) {}

const isPersonalLinkCode = Schema.is(PersonalLinkCode);

export class PersonalLinkInvitation extends Domain.Query(
  "PersonalLinkInvitation",
  {
    input: { code: Schema.String },
    success: Schema.Struct({ invitationId: InvitationId, guests: Schema.Array(GuestName) }),
    waitsFor: [InvitationDirectory],
    rejects: [PersonalLinkNotFound, InvitationDirectoryUnavailable],
  },
  {
    description:
      "The Invitation a Personal link code currently opens, with its Guest names. Asked by the website on every guest request.",
  },
) {}

export const PersonalLinkInvitationLive = PersonalLinkInvitation.toLayer(
  Effect.gen(function* () {
    const store = yield* InvitationDirectoryStore;
    return Effect.fnUntraced(function* ({ code }) {
      if (!isPersonalLinkCode(code)) return yield* new PersonalLinkNotFound();
      const row = yield* store.findByCode(code);
      if (Option.isNone(row)) return yield* new PersonalLinkNotFound();
      return { invitationId: row.value.invitationId, guests: row.value.guests };
    });
  }),
);
