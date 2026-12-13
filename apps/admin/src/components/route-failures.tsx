import { IconFileUnknown, IconMail, IconPlugConnectedX, IconRefresh } from "@tabler/icons-react";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@wedding/ui/components/button";
import { AppShell } from "./app-shell";
import { LoadFailure } from "./load-failure";

export function RouteNotFound() {
  return (
    <main className="flex flex-1 flex-col">
      <LoadFailure
        icon={<IconFileUnknown />}
        title="Page not found"
        description="This address doesn't exist in the admin."
        action={
          <Button render={<Link to="/" />}>
            <IconMail data-icon="inline-start" />
            See the Invitations
          </Button>
        }
      />
    </main>
  );
}

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="flex flex-1 flex-col">
      <LoadFailure
        icon={<IconPlugConnectedX />}
        title="Something went wrong"
        description="An unexpected error stopped this page from loading. Try again."
        action={
          <Button
            onClick={() => {
              reset();
              void router.invalidate();
            }}
          >
            <IconRefresh data-icon="inline-start" />
            Try again
          </Button>
        }
      />
    </main>
  );
}

export function RootError(props: ErrorComponentProps) {
  return (
    <AppShell email={null} crumb="Error">
      <RouteError {...props} />
    </AppShell>
  );
}
