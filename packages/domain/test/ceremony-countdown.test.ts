import { describe, expect, it } from "vitest";
import { ceremonyCountdown } from "../src/countdown/ceremony-countdown.ts";

describe("ceremonyCountdown", () => {
  it("counts down to the ceremony well before the day", () => {
    expect(ceremonyCountdown(new Date("2027-07-13T07:00:00Z"))).toEqual({
      _tag: "CountingDown",
      days: 2,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it("is still a countdown one second before July 15 00:00 PHT", () => {
    expect(ceremonyCountdown(new Date("2027-07-14T15:59:59Z"))).toEqual({
      _tag: "CountingDown",
      days: 0,
      hours: 15,
      minutes: 0,
      seconds: 1,
    });
  });

  it("is today at exactly July 15 00:00 PHT", () => {
    expect(ceremonyCountdown(new Date("2027-07-14T16:00:00Z"))).toEqual({
      _tag: "Today",
      hours: 15,
      minutes: 0,
      seconds: 0,
    });
  });

  it("is today with one second left at 14:59:59 PHT", () => {
    expect(ceremonyCountdown(new Date("2027-07-15T06:59:59Z"))).toEqual({
      _tag: "Today",
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
  });

  it("is just married at exactly 15:00 PHT", () => {
    expect(ceremonyCountdown(new Date("2027-07-15T07:00:00Z"))).toEqual({
      _tag: "JustMarried",
    });
  });

  it("stays just married afterwards", () => {
    expect(ceremonyCountdown(new Date("2028-01-01T00:00:00Z"))).toEqual({
      _tag: "JustMarried",
    });
  });
});
