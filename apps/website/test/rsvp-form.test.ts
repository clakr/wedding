import { describe, expect, it } from "vitest";
import {
  attendingField,
  describeShown,
  initialValues,
  nameField,
  readRsvpForm,
  SHOWN_FIELD,
  slotKey,
  type RsvpSheet,
} from "../src/lib/rsvp-form.ts";

const guestId = (n: number) => `guest-${n}` as RsvpSheet["guests"][number]["guestId"];

const sheetOf = (
  guests: ReadonlyArray<{ readonly n: number; readonly name: string; readonly plusOne?: boolean }>,
  openPlusOneSlots = 0,
): RsvpSheet =>
  ({
    invitationId: "invitation-1",
    guests: guests.map((guest) => ({
      guestId: guestId(guest.n),
      name: guest.name,
      plusOne: guest.plusOne ?? false,
      rsvp: null,
    })),
    openPlusOneSlots,
    messages: [],
  }) as unknown as RsvpSheet;

const formOf = (entries: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(entries)) form.set(name, value);
  return form;
};

const rendered = sheetOf([{ n: 1, name: "Ana Example" }, { n: 2, name: "Dana Sample", plusOne: true }], 1);

const answersFor = (sheet: RsvpSheet) =>
  Object.fromEntries(sheet.guests.map((guest) => [attendingField(guest.guestId), "yes"]));

const post = (shown: RsvpSheet, now: RsvpSheet, extra: Record<string, string> = {}) =>
  readRsvpForm(
    formOf({
      [SHOWN_FIELD]: describeShown(shown),
      ...answersFor(now),
      [nameField(guestId(2))]: "Dana Sample",
      ...extra,
    }),
    now,
  );

describe("readRsvpForm", () => {
  it("is Valid when the form shows what the sheet is now", () => {
    expect(post(rendered, rendered)._tag).toBe("Valid");
  });

  it("is Stale when a slot was withdrawn after the page loaded", () => {
    const now = sheetOf([{ n: 1, name: "Ana Example" }, { n: 2, name: "Dana Sample", plusOne: true }], 0);
    expect(post(rendered, now, { [nameField(slotKey(0))]: "Eli Sample", [attendingField(slotKey(0))]: "yes" })._tag).toBe(
      "Stale",
    );
  });

  it("is Stale when a Guest was added after the page loaded", () => {
    const now = sheetOf(
      [{ n: 1, name: "Ana Example" }, { n: 2, name: "Dana Sample", plusOne: true }, { n: 3, name: "Cara Example" }],
      1,
    );
    expect(post(rendered, now)._tag).toBe("Stale");
  });

  it("is Stale when a Guest was removed after the page loaded", () => {
    const now = sheetOf([{ n: 2, name: "Dana Sample", plusOne: true }], 1);
    expect(post(rendered, now)._tag).toBe("Stale");
  });

  it("is Stale when the couple renamed a plus-one after the page loaded", () => {
    const now = sheetOf([{ n: 1, name: "Ana Example" }, { n: 2, name: "Danielle Sample", plusOne: true }], 1);
    expect(post(rendered, now)._tag).toBe("Stale");
  });

  it("is Stale when the shown field is missing", () => {
    const form = formOf({ ...answersFor(rendered), [nameField(guestId(2))]: "Dana Sample" });
    expect(readRsvpForm(form, rendered)._tag).toBe("Stale");
  });

  it("resets a Stale form to the current sheet", () => {
    const now = sheetOf([{ n: 1, name: "Ana Example" }], 2);
    const result = post(rendered, now);
    expect(result._tag).toBe("Stale");
    expect(result.values).toEqual(initialValues(now));
  });

  it("sends no rename for an unchanged plus-one name", () => {
    const result = post(rendered, rendered, { [nameField(guestId(2))]: "  Dana Sample  " });
    expect(result._tag === "Valid" && result.plusOneNames).toEqual([]);
  });

  it("sends one rename for a changed plus-one name", () => {
    const result = post(rendered, rendered, { [nameField(guestId(2))]: " Dana Reyes " });
    expect(result._tag === "Valid" && result.plusOneNames).toEqual([{ guestId: guestId(2), name: "Dana Reyes" }]);
  });

  it("drops dietary notes for a no", () => {
    const result = post(rendered, rendered, {
      [attendingField(guestId(1))]: "no",
      [`dietary-notes:${guestId(1)}`]: "no nuts",
    });
    expect(result._tag === "Valid" && result.answers[0]).toEqual({ guestId: guestId(1), attending: false, dietaryNotes: "" });
  });

  it("needs an answer for a named slot", () => {
    const result = post(rendered, rendered, { [nameField(slotKey(0))]: "Eli Sample" });
    expect(result._tag).toBe("Invalid");
    expect(result._tag === "Invalid" && result.errors.answers.has(slotKey(0))).toBe(true);
  });

  it("skips an empty slot", () => {
    const result = post(rendered, rendered, { [nameField(slotKey(0))]: "   " });
    expect(result._tag === "Valid" && result.newPlusOnes).toEqual([]);
  });

  it("sends a named, answered slot as a new plus-one", () => {
    const result = post(rendered, rendered, { [nameField(slotKey(0))]: "Eli Sample", [attendingField(slotKey(0))]: "yes" });
    expect(result._tag === "Valid" && result.newPlusOnes).toEqual([
      { name: "Eli Sample", attending: true, dietaryNotes: "" },
    ]);
  });

  it("won't let a named plus-one be emptied", () => {
    const result = post(rendered, rendered, { [nameField(guestId(2))]: "  " });
    expect(result._tag).toBe("Invalid");
  });
});
