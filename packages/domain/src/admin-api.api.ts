import * as Domain from "@alchemy.run/domain";
import { Wedding } from "./wedding.model.ts";

export class AdminApi extends Domain.Api(
  "AdminApi",
  {
    model: Wedding,
    commands: [
      "CreateInvitation",
      "CancelPersonalLink",
      "ReissuePersonalLink",
      "AllowPlusOneSlot",
      "WithdrawPlusOneSlot",
      "AddGuest",
      "RenameGuest",
      "RemoveGuest",
    ],
    views: [],
    streams: [],
    queries: ["Invitations", "InvitationDetails", "Rsvps", "RsvpHistory"],
  },
  { description: "What the couple does in admin, behind Cloudflare Access." },
) {}
