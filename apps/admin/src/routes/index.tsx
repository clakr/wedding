import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Button } from "@wedding/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@wedding/ui/components/card";
import { Field, FieldError, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import { useId, useState } from "react";
import { listInvitations } from "../admin-api";
import { Route as RootRoute } from "./__root";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { created?: boolean } => ({
    created: search.created === true || search.created === "true" ? true : undefined,
  }),
  loader: () => listInvitations(),
  component: Invitations,
  errorComponent: InvitationsError,
});

function InvitationsError() {
  const router = useRouter();
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">Invitations</h1>
      <Field>
        <FieldError>Couldn't load the Invitations.</FieldError>
        <Button className="self-start" onClick={() => void router.invalidate()}>
          Try again
        </Button>
      </Field>
    </main>
  );
}

const searchable = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function Invitations() {
  const invitations = Route.useLoaderData();
  const { created } = Route.useSearch();
  const { websiteUrl } = RootRoute.useLoaderData();
  const [query, setQuery] = useState("");
  const searchId = useId();
  const terms = searchable(query).split(/\s+/).filter(Boolean);
  const shown = invitations.filter((invitation) => {
    const text = searchable([invitation.label, ...invitation.guests].join(" "));
    return terms.every((term) => text.includes(term));
  });

  return (
    <main className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-medium">Invitations</h1>
        <Button render={<Link to="/invitations/new" />}>New Invitation</Button>
      </div>
      <Field>
        <FieldLabel htmlFor={searchId}>Search by label or Guest name</FieldLabel>
        <Input id={searchId} type="search" value={query} onValueChange={setQuery} autoFocus />
      </Field>
      {created && (
        <p className="text-xs text-muted-foreground">
          The Invitation was created; it may take a moment to appear.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {shown.length} of {invitations.length} Invitations
      </p>
      {shown.map((invitation) => (
        <Card key={invitation.invitationId}>
          <CardHeader>
            <CardTitle>{invitation.label}</CardTitle>
            <CardDescription>{invitation.guests.join(", ")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <CopyLink label="RSVP link" url={new URL(`/rsvp/${invitation.code}`, websiteUrl).href} />
            <CopyLink label="Hashtag link" url={new URL(`/hashtag/${invitation.code}`, websiteUrl).href} />
          </CardContent>
        </Card>
      ))}
    </main>
  );
}

function CopyLink({ label, url }: { label: string; url: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const id = useId();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  };
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Input id={id} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
        <Button variant="outline" onClick={copy}>
          {status === "copied" ? "Copied" : status === "failed" ? "Select and copy" : "Copy"}
        </Button>
      </div>
    </Field>
  );
}
