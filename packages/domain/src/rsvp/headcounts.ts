import * as Schema from "effect/Schema";

export const Headcounts = Schema.Struct({
  attending: Schema.Int,
  declined: Schema.Int,
  noRsvp: Schema.Int,
});
export type Headcounts = typeof Headcounts.Type;

export const headcounts = (rsvps: ReadonlyArray<{ readonly attending: boolean } | null>): Headcounts => {
  let attending = 0;
  let declined = 0;
  let noRsvp = 0;
  for (const rsvp of rsvps) {
    if (rsvp === null) noRsvp++;
    else if (rsvp.attending) attending++;
    else declined++;
  }
  return { attending, declined, noRsvp };
};
