import type * as Rpc from "effect/rpc/Rpc";
import { describe, expect, it } from "vitest";
import { AdminApi } from "../src/admin-api.api.ts";
import { CoupleAccess } from "../src/couple.middleware.ts";
import { GuestApi } from "../src/guest-api.api.ts";

const served = (api: typeof AdminApi | typeof GuestApi) => [...api.group.requests.keys()].sort();

const guardedByCouple = (api: typeof AdminApi | typeof GuestApi) =>
  [...api.group.requests.values()].map((rpc) => [
    rpc._tag,
    (rpc as Rpc.AnyWithProps).middlewares.has(CoupleAccess),
  ]);

describe("Apis", () => {
  it("lets a Guest open a Personal link, read its RSVPs and submit them", () => {
    expect(served(GuestApi)).toEqual(["PersonalLinkInvitation", "PersonalLinkRsvps", "SubmitRsvp"]);
  });

  it("keeps the Guest calls out of admin, and the couple's calls out of the Guest Api", () => {
    expect(served(AdminApi)).toEqual([
      "AddGuest",
      "AllowPlusOneSlot",
      "CancelPersonalLink",
      "CreateInvitation",
      "InvitationDetails",
      "Invitations",
      "ReissuePersonalLink",
      "RemoveGuest",
      "RenameGuest",
      "RsvpHistory",
      "Rsvps",
      "WithdrawPlusOneSlot",
    ]);
  });

  it("guards every admin call with the couple's access", () => {
    expect(guardedByCouple(AdminApi).filter(([, guarded]) => !guarded)).toEqual([]);
  });

  it("asks nothing of the couple's access in the Guest Api", () => {
    expect(guardedByCouple(GuestApi).filter(([, guarded]) => guarded)).toEqual([]);
  });
});
