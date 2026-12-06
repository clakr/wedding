import { createRemoteJWKSet, jwtVerify } from "jose";

export interface AccessEnv {
  ACCESS_AUD?: string;
  ACCESS_TEAM_DOMAIN?: string;
}

export const IDENTITY_HEADER = "x-wedding-admin-email";

const DEV_EMAIL = "dev@localhost";

let teamKeys: ReturnType<typeof createRemoteJWKSet> | undefined;

const verifyAccessJwt = async (request: Request, env: AccessEnv) => {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token || !env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return undefined;

  const issuer = `https://${env.ACCESS_TEAM_DOMAIN}`;
  teamKeys ??= createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  try {
    const { payload } = await jwtVerify(token, teamKeys, {
      issuer,
      audience: env.ACCESS_AUD,
      algorithms: ["RS256"],
    });
    return typeof payload.email === "string" ? payload.email : undefined;
  } catch {
    return undefined;
  }
};

export const authenticate = (request: Request, env: AccessEnv) =>
  import.meta.env.DEV ? Promise.resolve(DEV_EMAIL) : verifyAccessJwt(request, env);
