import { IconArrowLeft } from "@tabler/icons-react";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { InvitationNotFound } from "@wedding/domain/invitation/invitation-not-found.rejection";
import { Button } from "@wedding/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@wedding/ui/components/card";
import { Field, FieldError } from "@wedding/ui/components/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@wedding/ui/components/table";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import type { ReactNode } from "react";
import { rsvpHistory } from "../admin-api";

export const Route = createFileRoute("/rsvps/$invitationId")({
  loader: ({ params }) => rsvpHistory(InvitationId.make(params.invitationId)),
  component: RsvpHistory,
  errorComponent: RsvpHistoryError,
});

const isNotFound = Schema.is(InvitationNotFound);

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const formatTime = (at: DateTime.DateTime) => timeFormat.format(DateTime.toEpochMillis(at));

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="-ml-2 self-start" render={<Link to="/rsvps" />}>
        <IconArrowLeft data-icon="inline-start" />
        All RSVPs
      </Button>
      <h1 className="text-lg font-medium">{title}</h1>
      {children}
    </main>
  );
}

function RsvpHistoryError({ error }: ErrorComponentProps) {
  const router = useRouter();
  if (isNotFound(error)) {
    return (
      <Page title="RSVP history">
        <p className="text-muted-foreground">There's no Invitation here. It may have just been created; try again in a moment.</p>
      </Page>
    );
  }
  return (
    <Page title="RSVP history">
      <Field>
        <FieldError>Couldn't load this Invitation's RSVPs.</FieldError>
        <Button className="self-start" onClick={() => void router.invalidate()}>
          Try again
        </Button>
      </Field>
    </Page>
  );
}

function RsvpHistory() {
  const { label, guests, removedGuests, submissions, messages } = Route.useLoaderData();
  const names = new Map([
    ...removedGuests.map((guest) => [guest.guestId, `${guest.name} (removed)`] as const),
    ...guests.map((guest) => [guest.guestId, guest.name] as const),
  ]);

  return (
    <Page title={label}>
      <p className="text-xs text-muted-foreground">Newest first.</p>
      <section aria-labelledby="submissions" className="flex flex-col gap-3">
        <h2 id="submissions" className="text-sm font-medium">
          RSVP submissions
        </h2>
        {submissions.length === 0 ? (
          <p className="text-muted-foreground">No RSVPs yet.</p>
        ) : (
          submissions.map((submission) => (
            <Card key={submission.seq} size="sm">
              <CardHeader>
                <CardTitle>{formatTime(submission.submittedAt)}</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Guest</TableHead>
                      <TableHead>Answer</TableHead>
                      <TableHead>Dietary notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submission.answers.map((answer) => (
                      <TableRow key={answer.guestId}>
                        <TableCell>{names.get(answer.guestId) ?? answer.guestId}</TableCell>
                        <TableCell>{answer.attending ? "Attending" : "Declined"}</TableCell>
                        <TableCell className="whitespace-normal">{answer.dietaryNotes}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))
        )}
      </section>
      <section aria-labelledby="messages" className="flex flex-col gap-3">
        <h2 id="messages" className="text-sm font-medium">
          Messages to the couple
        </h2>
        {messages.length === 0 ? (
          <p className="text-muted-foreground">No messages yet.</p>
        ) : (
          messages.map((sent) => (
            <Card key={sent.seq} size="sm">
              <CardHeader>
                <CardDescription>{formatTime(sent.sentAt)}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{sent.message}</p>
              </CardContent>
            </Card>
          ))
        )}
      </section>
    </Page>
  );
}
