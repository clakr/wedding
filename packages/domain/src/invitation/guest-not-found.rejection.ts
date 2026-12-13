import * as Domain from "@alchemy.run/domain";
import { GuestId } from "./guest.ts";

export class GuestNotFound extends Domain.Rejection(
  "GuestNotFound",
  { guestId: GuestId },
  { httpApiStatus: 404, description: "No Guest with this id is on the Invitation." },
) {}
