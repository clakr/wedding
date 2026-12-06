import start from "@tanstack/react-start/server-entry";
import { authenticate, IDENTITY_HEADER, type AccessEnv } from "./access";

export default {
  async fetch(request: Request, env: AccessEnv) {
    const email = await authenticate(request, env);
    if (email === undefined) {
      return new Response("Forbidden", { status: 403 });
    }

    const headers = new Headers(request.headers);
    headers.set(IDENTITY_HEADER, email);
    return start.fetch(new Request(request, { headers }));
  },
};
