import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { Separator } from "@wedding/ui/components/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@wedding/ui/components/sidebar";
import { Toaster } from "@wedding/ui/components/toast";
import globalsCss from "@wedding/ui/globals.css?url";
import { env } from "cloudflare:workers";
import type { ReactNode } from "react";
import { IDENTITY_HEADER } from "../access";
import { AppBreadcrumbs } from "../components/app-breadcrumbs";
import { AppSidebar } from "../components/app-sidebar";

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
    <SidebarProvider>
      <AppSidebar email={email} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
          <AppBreadcrumbs />
        </header>
        <div className="flex w-full flex-1 flex-col gap-6 p-4">
          <Outlet />
        </div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}
