import * as Domain from "@alchemy.run/domain";
import { Wedding } from "./wedding.model.ts";

export class GuestApi extends Domain.Api(
  "GuestApi",
  {
    model: Wedding,
    commands: [],
    views: [],
    streams: [],
    queries: ["PersonalLinkInvitation"],
  },
  {
    description:
      "What the website asks for a Guest, with no couple powers: which Invitation a Personal link code opens.",
  },
) {}
