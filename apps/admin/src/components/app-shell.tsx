import { Separator } from "@wedding/ui/components/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@wedding/ui/components/sidebar";
import { Toaster } from "@wedding/ui/components/toast";
import type { ReactNode } from "react";
import { AppBreadcrumbs } from "./app-breadcrumbs";
import { AppSidebar } from "./app-sidebar";

export function AppShell({
  email,
  crumb,
  children,
}: {
  email: string | null;
  crumb?: string;
  children: ReactNode;
}) {
  return (
    <SidebarProvider>
      <AppSidebar email={email} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
          <AppBreadcrumbs only={crumb} />
        </header>
        <div className="flex w-full flex-1 flex-col gap-6 p-4">{children}</div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  );
}
