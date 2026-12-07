import start from "@tanstack/react-start/server-entry";
import { authenticate, IDENTITY_HEADER, type AccessEnv } from "./access";

interface Env extends AccessEnv {
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env) {
    const email = await authenticate(request, env);
    if (email === undefined) {
      return new Response("Forbidden", { status: 403 });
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
