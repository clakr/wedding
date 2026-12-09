import { IconLogout, IconSelector } from "@tabler/icons-react";
import { Avatar, AvatarFallback } from "@wedding/ui/components/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@wedding/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@wedding/ui/components/sidebar";

const ACCESS_LOGOUT_PATH = "/cdn-cgi/access/logout";

function UserIdentity({ email }: { email: string }) {
  return (
    <>
      <Avatar>
        <AvatarFallback>{email.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="flex-1 truncate text-left text-sm">{email}</span>
    </>
  );
}

export function NavUser({ email }: { email: string }) {
  const { isMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}
          >
            <UserIdentity email={email} />
            <IconSelector className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-fit"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 font-normal">
                <UserIdentity email={email} />
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<a href={ACCESS_LOGOUT_PATH} />}>
                <IconLogout />
                Log out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
