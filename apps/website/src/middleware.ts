import { defineMiddleware } from "astro:middleware";

const GUEST_PATH = /^\/(rsvp|hashtag)(\/|$)|^\/forget$/;

/** Guest pages are private: not indexed, never cached, and their address never sent to other sites. */
const GUEST_HEADERS = {
  "X-Robots-Tag": "noindex",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!GUEST_PATH.test(context.url.pathname)) return response;
  // A copy, because a response's headers may be immutable. Astro adds cookies after this.
  const guarded = new Response(response.body, response);
  for (const [name, value] of Object.entries(GUEST_HEADERS)) guarded.headers.set(name, value);
  return guarded;
});
