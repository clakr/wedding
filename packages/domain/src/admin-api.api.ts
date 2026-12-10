import * as Domain from "@alchemy.run/domain";
import { Wedding } from "./wedding.model.ts";

export class AdminApi extends Domain.Api(
  "AdminApi",
  {
    model: Wedding,
    commands: ["CreateInvitation", "CancelPersonalLink", "ReissuePersonalLink"],
    views: [],
    streams: [],
    queries: ["Invitations"],
  },
  { description: "What the couple does in admin, behind Cloudflare Access." },
) {}
