import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import globalsCss from "@wedding/ui/globals.css?url";
import { env } from "cloudflare:workers";
import type { ReactNode } from "react";
import { IDENTITY_HEADER } from "../access";
import { AppShell } from "../components/app-shell";
import { RootError } from "../components/route-failures";

const getAdminContext = createServerFn().handler(() => ({
  email: getRequestHeader(IDENTITY_HEADER) ?? null,
  websiteUrl: env.WEBSITE_URL,
}));

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "robots", content: "noindex" },
      { title: "Wedding admin" },
    ],
    links: [{ rel: "stylesheet", href: globalsCss }],
  }),
  loader: () => getAdminContext(),
  ssr: false,
  shellComponent: RootDocument,
  component: Layout,
  errorComponent: RootError,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Layout() {
  const { email } = Route.useLoaderData();
  return (
    <AppShell email={email}>
      <Outlet />
    </AppShell>
  );
}
