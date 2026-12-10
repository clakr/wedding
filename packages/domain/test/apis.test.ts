import { describe, expect, it } from "vitest";
import { AdminApi } from "../src/admin-api.api.ts";
import { GuestApi } from "../src/guest-api.api.ts";

const served = (api: typeof AdminApi | typeof GuestApi) => [...api.group.requests.keys()].sort();

describe("Apis", () => {
  it("lets a Guest ask only which Invitation a Personal link opens", () => {
    expect(served(GuestApi)).toEqual(["PersonalLinkInvitation"]);
  });

  it("keeps the Guest query out of admin, and the couple's commands out of the Guest Api", () => {
    expect(served(AdminApi)).toEqual([
      "CancelPersonalLink",
      "CreateInvitation",
      "Invitations",
      "ReissuePersonalLink",
    ]);
  });
});
