import { holdsServerKey } from "@wedding/domain/couple.middleware";
import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";

const GUEST_PATH = /^\/(rsvp|hashtag)(\/|$)|^\/forget$/;

const GUEST_HEADERS = {
  "X-Robots-Tag": "noindex",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};

export const onRequest = defineMiddleware(async (context, next) => {
  if (holdsServerKey(env)) {
    console.error("Refusing to serve: the website was given SERVER_KEY, which only the server and the admin may hold.");
    return new Response("Misconfigured", { status: 500 });
  }
  const response = await next();
  if (!GUEST_PATH.test(context.url.pathname)) return response;
  // A copy, because a response's headers may be immutable. Astro adds cookies after this.
  const guarded = new Response(response.body, response);
  for (const [name, value] of Object.entries(GUEST_HEADERS)) guarded.headers.set(name, value);
  return guarded;
});
