import { describe, expect, it } from "vitest";
import { headcounts } from "../src/rsvp/headcounts.ts";

describe("headcounts", () => {
  it("is all zeros with no Guests", () => {
    expect(headcounts([])).toEqual({ attending: 0, declined: 0, noRsvp: 0 });
  });

  it("counts Guests with no RSVP as having no RSVP yet", () => {
    expect(headcounts([null, null])).toEqual({ attending: 0, declined: 0, noRsvp: 2 });
  });

  it("counts each Guest once by their current answer", () => {
    expect(
      headcounts([{ attending: true }, { attending: false }, null, { attending: true }, { attending: true }]),
    ).toEqual({ attending: 3, declined: 1, noRsvp: 1 });
  });
});
