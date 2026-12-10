import * as Domain from "@alchemy.run/domain";
import { InvitationId } from "./invitation.id.ts";

export class InvitationNotFound extends Domain.Rejection(
  "InvitationNotFound",
  { invitationId: InvitationId },
  { httpApiStatus: 404, description: "No Invitation was created with this id." },
) {}
