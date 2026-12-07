import { createRootRoute, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import globalsCss from "@wedding/ui/globals.css?url";
import { env } from "cloudflare:workers";
import type { ReactNode } from "react";
import { IDENTITY_HEADER } from "../access";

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
    <div className="mx-auto flex max-w-2xl flex-col gap-6 p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <Link to="/" className="font-medium">
          Wedding admin
        </Link>
        <span className="text-xs text-muted-foreground">Signed in as {email}</span>
      </header>
      <Outlet />
    </div>
  );
}
