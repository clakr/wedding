/** 2027-07-15 15:00 Philippine time (UTC+8, no DST). */
const CEREMONY_MS = Date.parse("2027-07-15T07:00:00Z");
/** 2027-07-15 00:00 Philippine time: the ceremony is at 15:00. */
const CEREMONY_DAY_START_MS = CEREMONY_MS - 15 * 60 * 60 * 1000;

export type CeremonyCountdown =
  | {
      readonly _tag: "CountingDown";
      readonly days: number;
      readonly hours: number;
      readonly minutes: number;
      readonly seconds: number;
    }
  | {
      readonly _tag: "Today";
      readonly hours: number;
      readonly minutes: number;
      readonly seconds: number;
    }
  | { readonly _tag: "JustMarried" };

/**
 * Where the ceremony countdown stands at `now`. Pure and independent of the
 * visitor's time zone: it only compares instants. Remaining time is never zero
 * or negative; from the ceremony onward the state is `JustMarried`.
 */
export const ceremonyCountdown = (now: Date): CeremonyCountdown => {
  const nowMs = now.getTime();
  if (nowMs >= CEREMONY_MS) return { _tag: "JustMarried" };

  const totalSeconds = Math.ceil((CEREMONY_MS - nowMs) / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const totalHours = Math.floor(totalSeconds / 3600);

  if (nowMs >= CEREMONY_DAY_START_MS) {
    return { _tag: "Today", hours: totalHours, minutes, seconds };
  }
  return {
    _tag: "CountingDown",
    days: Math.floor(totalHours / 24),
    hours: totalHours % 24,
    minutes,
    seconds,
  };
};
