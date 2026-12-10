import type { APIRoute } from "astro";
import { clearInvitationCookie } from "../lib/invitation-cookie.ts";

/** "Not you?": forgets the Invitation this device opened, then shows "use your Personal link". */
export const POST: APIRoute = async ({ cookies, request }) => {
  const from = (await request.formData()).get("from");
  clearInvitationCookie(cookies);
  return new Response(null, {
    status: 303,
    headers: { Location: from === "/hashtag" ? "/hashtag" : "/rsvp" },
  });
};
