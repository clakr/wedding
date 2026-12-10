import type { AstroCookies, AstroCookieSetOptions } from "astro";

export const INVITATION_COOKIE = "invitation";

const options = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const satisfies AstroCookieSetOptions;

const EXPIRES = new Date("2027-07-31T23:59:59+08:00");

export const readInvitationCookie = (cookies: AstroCookies) => cookies.get(INVITATION_COOKIE)?.value;

export const setInvitationCookie = (cookies: AstroCookies, code: string) =>
  cookies.set(INVITATION_COOKIE, code, { ...options, expires: EXPIRES });

export const clearInvitationCookie = (cookies: AstroCookies) => cookies.delete(INVITATION_COOKIE, options);
