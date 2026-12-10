declare module "cloudflare:workers" {
  export const env: {
    SERVER: { fetch: typeof fetch };
  };
}
