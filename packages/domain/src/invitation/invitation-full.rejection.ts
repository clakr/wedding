import * as Domain from "@alchemy.run/domain";
import { INVITATION_CAPACITY } from "./guest.ts";

export class InvitationFull extends Domain.Rejection(
  "InvitationFull",
  {},
  {
    httpApiStatus: 409,
    description: `The Invitation already holds ${INVITATION_CAPACITY} people, counting its Guests and open Plus-one slots.`,
  },
) {}
