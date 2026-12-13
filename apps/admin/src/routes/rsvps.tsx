import { IconMail, IconPlugConnectedX, IconRefresh, IconUsers } from "@tabler/icons-react";
import { createFileRoute, Link, Outlet, stripSearchParams, useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@wedding/ui/components/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@wedding/ui/components/card";
import { Field, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Schema from "effect/Schema";
import { useCallback, useId } from "react";
import { listRsvps } from "../admin-api";
import { EmptyState } from "../components/empty-state";
import { LoadFailure } from "../components/load-failure";
import { RsvpsTable } from "../components/rsvps-table";
import { pageParam, searchQuery, sizeParam, sortParam } from "../table-search";
import { useClampedPage } from "../use-clamped-page";
import { useListSearch } from "../use-list-search";

const sort = sortParam(
  ["invitation", "-invitation", "guest", "-guest", "answer", "-answer", "lastRsvp", "-lastRsvp"],
  "invitation",
);

const defaultSearch = { q: "", sort: "invitation", page: pageParam.default, size: sizeParam.default };

const SearchParams = Schema.Struct({
  q: searchQuery(defaultSearch.q),
  sort: sort.schema,
  page: pageParam.schema,
  size: sizeParam.schema,
});

export const Route = createFileRoute("/rsvps")({
  validateSearch: Schema.toStandardSchemaV1(SearchParams),
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loader: () => listRsvps(),
  component: Rsvps,
  errorComponent: RsvpsError,
});

function RsvpsError() {
  const router = useRouter();
  return (
    <main className="flex flex-1 flex-col">
      <LoadFailure
        icon={<IconPlugConnectedX />}
        title="Couldn't load the RSVPs"
        description="Something went wrong while loading the RSVPs. Try again."
        action={
          <Button onClick={() => void router.invalidate()}>
            <IconRefresh data-icon="inline-start" />
            Try again
          </Button>
        }
      />
    </main>
  );
}

function Headcount({ title, count }: { title: string; count: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{count}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function Rsvps() {
  const { guests, headcounts, openPlusOneSlots } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const searchId = useId();
  const update = useCallback(
    (change: (prev: typeof search) => typeof search) => void navigate({ search: change, replace: true }),
    [navigate],
  );
  const { query, changeQuery, changeSorting, changePage, changeSize } = useListSearch({ search, sort, update });
  useClampedPage({ total: guests.length, size: search.size, page: search.page, onPageChange: changePage });

  return (
    <main className="flex flex-1 flex-col gap-4">
      <h1 className="text-lg font-medium">RSVPs</h1>
      <section aria-label="Headcounts" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Headcount title="Attending" count={headcounts.attending} />
        <Headcount title="Declined" count={headcounts.declined} />
        <Headcount title="No RSVP yet" count={headcounts.noRsvp} />
        <Headcount title="Open Plus-one slots" count={openPlusOneSlots} />
      </section>
      {guests.length === 0 ? (
        <EmptyState
          icon={<IconUsers />}
          title="No RSVPs yet"
          description="Create an Invitation first. Its Guests' RSVPs will show up here."
          action={
            <Button render={<Link to="/" />}>
              <IconMail data-icon="inline-start" />
              See the Invitations
            </Button>
          }
        />
      ) : (
        <>
          <Field>
            <FieldLabel htmlFor={searchId}>Search by Invitation, Guest name or dietary notes</FieldLabel>
            <Input id={searchId} type="search" value={query} onValueChange={changeQuery} />
          </Field>
          <RsvpsTable
            guests={guests}
            query={query}
            sorting={sort.toSorting(search.sort)}
            onSortingChange={changeSorting}
            page={search.page}
            size={search.size}
            onPageChange={changePage}
            onSizeChange={changeSize}
            onClearSearch={() => changeQuery("")}
          />
        </>
      )}
      <Outlet />
    </main>
  );
}
