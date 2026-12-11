import * as DateTime from "effect/DateTime";

export const RSVP_DEADLINE = DateTime.makeUnsafe("2027-05-16T00:00:00+08:00");

export const RSVP_LAST_OPEN_INSTANT = DateTime.subtract(RSVP_DEADLINE, { milliseconds: 1 });

export const RSVP_TIME_ZONE = "Asia/Manila";

export const isRsvpOpen = (now: DateTime.DateTime) => DateTime.isLessThan(now, RSVP_DEADLINE);
