import type { AstroCookies, AstroCookieSetOptions } from "astro";

/** Holds the current Personal link code of the Invitation this device opened. */
export const INVITATION_COOKIE = "invitation";

const options = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const satisfies AstroCookieSetOptions;

/** 2027-07-31 23:59:59 Philippine time (UTC+8). A fixed date, so every device stops on the same day. */
const EXPIRES = new Date("2027-07-31T15:59:59Z");

export const readInvitationCookie = (cookies: AstroCookies) => cookies.get(INVITATION_COOKIE)?.value;

export const setInvitationCookie = (cookies: AstroCookies, code: string) =>
  cookies.set(INVITATION_COOKIE, code, { ...options, expires: EXPIRES });

export const clearInvitationCookie = (cookies: AstroCookies) => cookies.delete(INVITATION_COOKIE, options);
