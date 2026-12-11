import { IconCalendarCheck, IconMail } from "@tabler/icons-react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@wedding/ui/components/sidebar";
import { NavUser } from "./nav-user";

export function AppSidebar({ email }: { email: string | null }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to="/" />}
                isActive={pathname === "/"}
                tooltip="Invitations"
              >
                <IconMail />
                <span>Invitations</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to="/rsvps" />}
                isActive={pathname === "/rsvps" || pathname.startsWith("/rsvps/")}
                tooltip="RSVPs"
              >
                <IconCalendarCheck />
                <span>RSVPs</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      {email && (
        <SidebarFooter>
          <NavUser email={email} />
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}
