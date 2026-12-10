import start from "@tanstack/react-start/server-entry";
import { COUPLE_EMAIL_HEADER, SERVER_KEY_ENV, SERVER_KEY_HEADER } from "@wedding/domain/couple.middleware";
import { authenticate, IDENTITY_HEADER, type AccessEnv } from "./access";

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env extends AccessEnv {
  ASSETS?: Fetcher;
  SERVER: Fetcher;
  [SERVER_KEY_ENV]?: string;
}

export default {
  async fetch(request: Request, env: Env) {
    const email = await authenticate(request, env);
    if (email === undefined) {
      return new Response("Forbidden", { status: 403 });
    }

    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) {
      const headers = new Headers(request.headers);
      headers.set(COUPLE_EMAIL_HEADER, email);
      const serverKey = env[SERVER_KEY_ENV];
      if (!serverKey) return new Response("Server key missing", { status: 500 });
      headers.set(SERVER_KEY_HEADER, serverKey);
      return env.SERVER.fetch(new Request(request, { headers }));
    }

    if (env.ASSETS && (request.method === "GET" || request.method === "HEAD")) {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) return asset;
    }

    const headers = new Headers(request.headers);
    headers.set(IDENTITY_HEADER, email);
    return start.fetch(new Request(request, { headers }));
  },
};
