import type { AstroCookies, AstroCookieSetOptions } from "astro";

const RSVP_SAVED_COOKIE = "rsvp-saved";

const options = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/rsvp",
} as const satisfies AstroCookieSetOptions;

export const flagRsvpSaved = (cookies: AstroCookies) =>
  cookies.set(RSVP_SAVED_COOKIE, "1", { ...options, maxAge: 60 });

export const takeRsvpSaved = (cookies: AstroCookies) => {
  if (!cookies.has(RSVP_SAVED_COOKIE)) return false;
  cookies.delete(RSVP_SAVED_COOKIE, options);
  return true;
};
