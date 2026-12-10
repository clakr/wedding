declare module "cloudflare:workers" {
  export const env: {
    /** The Server Worker, over a service binding. The website only calls its Guest Api. */
    SERVER: { fetch: typeof fetch };
  };
}
