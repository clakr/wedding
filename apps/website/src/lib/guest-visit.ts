import type { AstroGlobal } from "astro";
import {
  clearInvitationCookie,
  readInvitationCookie,
  setInvitationCookie,
} from "./invitation-cookie.ts";
import { type Opening, openPersonalLink } from "./personal-link.ts";

export type GuestPath = "/rsvp" | "/hashtag";

export type GuestView =
  | { readonly _tag: "Greeting"; readonly guests: ReadonlyArray<string> }
  | { readonly _tag: "UsePersonalLink" }
  | { readonly _tag: "Unavailable" };

export type CookieVisit<A> =
  | { readonly _tag: "Opened"; readonly code: string; readonly value: A }
  | { readonly _tag: "UsePersonalLink" }
  | { readonly _tag: "Unavailable" };

export const openFromLink = async (
  astro: AstroGlobal,
  path: GuestPath,
): Promise<Response | GuestView> => {
  const code = astro.params.code ?? "";
  const opened = await openPersonalLink(code);
  switch (opened._tag) {
    case "Opened":
      setInvitationCookie(astro.cookies, code);
      return new Response(null, { status: 303, headers: { Location: path } });
    case "NotFound":
      astro.response.status = 404;
      return { _tag: "UsePersonalLink" };
    case "Unavailable":
      astro.response.status = 503;
      return { _tag: "Unavailable" };
  }
};

export const visitFromCookie = async <A>(
  astro: AstroGlobal,
  open: (code: string) => Promise<Opening<A>>,
): Promise<CookieVisit<A>> => {
  const code = readInvitationCookie(astro.cookies);
  if (code === undefined) return { _tag: "UsePersonalLink" };
  const opened = await open(code);
  switch (opened._tag) {
    case "Opened":
      return { _tag: "Opened", code, value: opened.value };
    case "NotFound":
      clearInvitationCookie(astro.cookies);
      return { _tag: "UsePersonalLink" };
    case "Unavailable":
      astro.response.status = 503;
      return { _tag: "Unavailable" };
  }
};

export const openFromCookie = async (astro: AstroGlobal): Promise<GuestView> => {
  const visit = await visitFromCookie(astro, openPersonalLink);
  return visit._tag === "Opened" ? { _tag: "Greeting", guests: visit.value.guests } : visit;
};
