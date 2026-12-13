import { IconChevronLeft, IconChevronLeftPipe, IconChevronRight, IconChevronRightPipe } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { INVITATION_CAPACITY } from "@wedding/domain/invitation/guest";
import {
  Pagination,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@wedding/ui/components/pagination";
import type { ComponentProps } from "react";
import { GUESTS_PAGE_SIZE } from "./guests-table";

const stepLink = (props: ComponentProps<"a">, state: { disabled: boolean }) => (
  <Link {...props} to="." replace disabled={state.disabled} />
);

const countText = (people: number, page: number, pageCount: number) => {
  if (pageCount > 1) {
    const start = (page - 1) * GUESTS_PAGE_SIZE + 1;
    const end = Math.min(page * GUESTS_PAGE_SIZE, people);
    return `${start}–${end} of ${people}`;
  }
  return people === 1 ? "1 person" : `${people} people`;
};

function Capacity({ people }: { people: number }) {
  const placesLeft = INVITATION_CAPACITY - people;
  if (placesLeft <= 0) return <span className="text-destructive">Full</span>;
  return <>{placesLeft === 1 ? "1 place left" : `${placesLeft} places left`}</>;
}

export function GuestsFooter({
  invitationId,
  people,
  page,
}: {
  invitationId: string;
  people: number;
  page: number;
}) {
  const pageCount = Math.max(1, Math.ceil(people / GUESTS_PAGE_SIZE));
  const pageHref = (target: number) =>
    target === 1 ? `/invitations/${invitationId}` : `/invitations/${invitationId}?page=${target}`;

  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm whitespace-nowrap text-muted-foreground" aria-live="polite">
        {countText(people, page, pageCount)} · <Capacity people={people} />
      </p>
      {pageCount > 1 && (
        <Pagination aria-label="Guests pages" page={page} pageCount={pageCount} getHref={pageHref}>
          <PaginationList>
            <PaginationItem>
              <PaginationFirst aria-label="Go to first page" render={stepLink}>
                <IconChevronLeftPipe className="size-4" />
              </PaginationFirst>
            </PaginationItem>
            <PaginationItem>
              <PaginationPrevious aria-label="Go to previous page" render={stepLink}>
                <IconChevronLeft className="size-4" />
              </PaginationPrevious>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext aria-label="Go to next page" render={stepLink}>
                <IconChevronRight className="size-4" />
              </PaginationNext>
            </PaginationItem>
            <PaginationItem>
              <PaginationLast aria-label="Go to last page" render={stepLink}>
                <IconChevronRightPipe className="size-4" />
              </PaginationLast>
            </PaginationItem>
          </PaginationList>
        </Pagination>
      )}
    </div>
  );
}
