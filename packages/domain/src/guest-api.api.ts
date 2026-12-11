import * as Domain from "@alchemy.run/domain";
import { Wedding } from "./wedding.model.ts";

export class GuestApi extends Domain.Api(
  "GuestApi",
  {
    model: Wedding,
    commands: ["SubmitRsvp"],
    views: [],
    streams: [],
    queries: ["PersonalLinkInvitation", "PersonalLinkRsvps"],
  },
  {
    description:
      "What the website does for a Guest, with no couple powers: which Invitation a Personal link code opens, and its RSVPs.",
  },
) {}
