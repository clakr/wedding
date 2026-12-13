import {
  IconCalendarCheck,
  IconClipboardCheck,
  IconHistory,
  IconMailOff,
  IconMessage,
  IconPlugConnectedX,
  IconRefresh,
} from "@tabler/icons-react";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { GuestId } from "@wedding/domain/invitation/guest";
import { InvitationId } from "@wedding/domain/invitation/invitation.id";
import { InvitationNotFound } from "@wedding/domain/invitation/invitation-not-found.rejection";
import type { RsvpAnswer } from "@wedding/domain/rsvp/rsvp-answer";
import { Button } from "@wedding/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@wedding/ui/components/sheet";
import { Skeleton } from "@wedding/ui/components/skeleton";
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@wedding/ui/components/timeline";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import type { ReactNode } from "react";
import { rsvpHistory } from "../admin-api";
import { EmptyState } from "../components/empty-state";
import { LoadFailure } from "../components/load-failure";
import { useDismissSheet } from "../use-dismiss-sheet";

export const Route = createFileRoute("/rsvps/$invitationId")({
  loader: ({ params }) => rsvpHistory(InvitationId.make(params.invitationId)),
  component: RsvpHistory,
  pendingComponent: RsvpHistoryPending,
  errorComponent: RsvpHistoryError,
});

const isNotFound = Schema.is(InvitationNotFound);

const UNKNOWN_GUEST = "Unknown Guest";

const HISTORY_DESCRIPTION = "RSVPs and messages to the couple, newest first.";

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const formatTime = (at: DateTime.DateTime) => timeFormat.format(DateTime.toEpochMillis(at));

function useCloseHistory() {
  const navigate = Route.useNavigate();
  return useDismissSheet(() => navigate({ to: "/rsvps", search: (prev) => prev, replace: true })).dismiss;
}

function HistorySheet({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const close = useCloseHistory();
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent side="right" initialFocus="content" className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="pe-8 break-words">{title}</SheetTitle>
          <SheetDescription>{description ?? HISTORY_DESCRIPTION}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

function RsvpHistoryPending() {
  return (
    <HistorySheet title="RSVP history" description="Loading the RSVPs and messages…">
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-16 w-full" />
      </div>
    </HistorySheet>
  );
}

function RsvpHistoryError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const close = useCloseHistory();
  if (isNotFound(error)) {
    return (
      <HistorySheet title="RSVP history">
        <LoadFailure
          icon={<IconMailOff />}
          title="Invitation not found"
          description="There's no Invitation at this address. It may have been removed."
          action={
            <Button onClick={close}>
              <IconCalendarCheck data-icon="inline-start" />
              See the RSVPs
            </Button>
          }
        />
      </HistorySheet>
    );
  }
  return (
    <HistorySheet title="RSVP history">
      <LoadFailure
        icon={<IconPlugConnectedX />}
        title="Couldn't load the RSVP history"
        description="Something went wrong while loading this Invitation's RSVPs. Try again."
        action={
          <Button onClick={() => void router.invalidate()}>
            <IconRefresh data-icon="inline-start" />
            Try again
          </Button>
        }
      />
    </HistorySheet>
  );
}

function GuestGroup({
  title,
  answers,
  nameOf,
}: {
  title: string;
  answers: ReadonlyArray<RsvpAnswer>;
  nameOf: (guestId: GuestId) => string;
}) {
  if (answers.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-medium text-muted-foreground">
        {title} ({answers.length})
      </p>
      <ul className="flex flex-col gap-2">
        {answers.map((answer) => (
          <li key={answer.guestId} className="flex min-w-0 flex-col gap-0.5">
            <span className="break-words text-foreground">{nameOf(answer.guestId)}</span>
            {answer.dietaryNotes !== "" && (
              <span className="break-words whitespace-pre-wrap text-muted-foreground">{answer.dietaryNotes}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RsvpHistory() {
  const { label, guests, removedGuests, submissions, messages } = Route.useLoaderData();
  const names = new Map<GuestId, string>([
    ...removedGuests.map((guest) => [guest.guestId, `${guest.name} (removed)`] as const),
    ...guests.map((guest) => [guest.guestId, guest.name] as const),
  ]);
  const nameOf = (guestId: GuestId) => names.get(guestId) ?? UNKNOWN_GUEST;

  const entries = [
    ...submissions.map((submission) => ({
      kind: "submission" as const,
      key: `submission-${submission.seq}`,
      at: submission.submittedAt,
      submission,
    })),
    ...messages.map((sent) => ({
      kind: "message" as const,
      key: `message-${sent.seq}`,
      at: sent.sentAt,
      sent,
    })),
  ].sort(
    (a, b) =>
      DateTime.toEpochMillis(b.at) - DateTime.toEpochMillis(a.at) ||
      Number(b.kind === "message") - Number(a.kind === "message"),
  );

  return (
    <HistorySheet title={label}>
      {entries.length === 0 ? (
        <EmptyState
          icon={<IconHistory />}
          title="No RSVPs yet"
          description="RSVPs and messages from this Invitation's Guests will show up here."
        />
      ) : (
        <Timeline aria-label={HISTORY_DESCRIPTION}>
          {entries.map((entry) => (
            <TimelineItem key={entry.key}>
              <TimelineMarker>
                {entry.kind === "submission" ? <IconClipboardCheck /> : <IconMessage />}
              </TimelineMarker>
              <TimelineConnector />
              <TimelineTitle>{entry.kind === "submission" ? "RSVP" : "Message to the couple"}</TimelineTitle>
              <TimelineTime dateTime={DateTime.formatIso(entry.at)}>{formatTime(entry.at)}</TimelineTime>
              <TimelineDescription render={<div />}>
                {entry.kind === "submission" ? (
                  <div className="flex flex-col gap-3">
                    <GuestGroup
                      title="Attending"
                      answers={entry.submission.answers.filter((answer) => answer.attending)}
                      nameOf={nameOf}
                    />
                    <GuestGroup
                      title="Declined"
                      answers={entry.submission.answers.filter((answer) => !answer.attending)}
                      nameOf={nameOf}
                    />
                  </div>
                ) : (
                  <p className="break-words whitespace-pre-wrap text-foreground">{entry.sent.message}</p>
                )}
              </TimelineDescription>
            </TimelineItem>
          ))}
        </Timeline>
      )}
    </HistorySheet>
  );
}
