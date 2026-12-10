import type { AstroGlobal } from "astro";
import {
  clearInvitationCookie,
  readInvitationCookie,
  setInvitationCookie,
} from "./invitation-cookie.ts";
import { openPersonalLink } from "./personal-link.ts";

export type GuestPath = "/rsvp" | "/hashtag";

/** What a guest page shows. */
export type GuestView =
  | { readonly _tag: "Greeting"; readonly guests: ReadonlyArray<string> }
  | { readonly _tag: "UsePersonalLink" }
  | { readonly _tag: "Unavailable" };

/**
 * `/rsvp/<code>` and `/hashtag/<code>`: a code that opens an Invitation is kept in the Invitation
 * cookie, and the Guest goes to the clean path so the code leaves the address bar. Any other code
 * shows "use your Personal link", without a redirect, and leaves an existing cookie as it is.
 */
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

/** `/rsvp` and `/hashtag`: the Invitation cookie is checked with the server on every request. */
export const openFromCookie = async (astro: AstroGlobal): Promise<GuestView> => {
  const code = readInvitationCookie(astro.cookies);
  if (code === undefined) return { _tag: "UsePersonalLink" };
  const opened = await openPersonalLink(code);
  switch (opened._tag) {
    case "Opened":
      return { _tag: "Greeting", guests: opened.guests };
    case "NotFound":
      clearInvitationCookie(astro.cookies);
      return { _tag: "UsePersonalLink" };
    case "Unavailable":
      astro.response.status = 503;
      return { _tag: "Unavailable" };
  }
};
