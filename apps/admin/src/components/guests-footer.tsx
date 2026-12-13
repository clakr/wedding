import { INVITATION_CAPACITY } from "@wedding/domain/invitation/guest";
import { pageCountOf, pageRange } from "../table-search";
import { GUESTS_PAGE_SIZE } from "./guests-table";
import { PageSteps } from "./page-steps";

const countText = (people: number, page: number, pageCount: number) => {
  if (pageCount > 1) {
    const { start, end } = pageRange(people, page, GUESTS_PAGE_SIZE);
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
  people,
  page,
}: {
  people: number;
  page: number;
}) {
  const pageCount = pageCountOf(people, GUESTS_PAGE_SIZE);
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm whitespace-nowrap text-muted-foreground" aria-live="polite">
        {countText(people, page, pageCount)} · <Capacity people={people} />
      </p>
      {pageCount > 1 && (
        <PageSteps label="Guests pages" page={page} pageCount={pageCount} />
      )}
    </div>
  );
}
