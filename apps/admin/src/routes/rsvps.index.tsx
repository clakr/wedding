import { createFileRoute, stripSearchParams, useNavigate, useRouter } from "@tanstack/react-router";
import type { SortingState, Updater } from "@tanstack/react-table";
import { Button } from "@wedding/ui/components/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@wedding/ui/components/card";
import { Field, FieldError, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import * as Schema from "effect/Schema";
import { useId, useState } from "react";
import { listRsvps } from "../admin-api";
import { RsvpsTable } from "../components/rsvps-table";
import { searchQuery, sortParam } from "../table-search";

const sort = sortParam(
  ["invitation", "-invitation", "guest", "-guest", "answer", "-answer", "lastRsvp", "-lastRsvp"],
  "invitation",
);

const defaultSearch = { q: "", sort: "invitation" };

const SearchParams = Schema.Struct({ q: searchQuery(defaultSearch.q), sort: sort.schema });

export const Route = createFileRoute("/rsvps/")({
  validateSearch: Schema.toStandardSchemaV1(SearchParams),
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loader: () => listRsvps(),
  component: Rsvps,
  errorComponent: RsvpsError,
});

function RsvpsError() {
  const router = useRouter();
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">RSVPs</h1>
      <Field>
        <FieldError>Couldn't load the RSVPs.</FieldError>
        <Button className="self-start" onClick={() => void router.invalidate()}>
          Try again
        </Button>
      </Field>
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
  const { q, sort: sortBy } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const searchId = useId();
  const [query, setQuery] = useState(q);

  const search = (value: string) => {
    setQuery(value);
    const trimmed = value.trim();
    void navigate({ search: (prev) => ({ ...prev, q: trimmed }), replace: true });
  };

  const changeSorting = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sort.toSorting(sortBy)) : updater;
    void navigate({ search: (prev) => ({ ...prev, sort: sort.fromSorting(next) }), replace: true });
  };

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">RSVPs</h1>
      <section aria-label="Headcounts" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Headcount title="Attending" count={headcounts.attending} />
        <Headcount title="Declined" count={headcounts.declined} />
        <Headcount title="No RSVP yet" count={headcounts.noRsvp} />
        <Headcount title="Open Plus-one slots" count={openPlusOneSlots} />
      </section>
      <Field>
        <FieldLabel htmlFor={searchId}>Search by Invitation, Guest name or dietary notes</FieldLabel>
        <Input id={searchId} type="search" value={query} onValueChange={search} />
      </Field>
      <RsvpsTable guests={guests} query={query} sorting={sort.toSorting(sortBy)} onSortingChange={changeSorting} />
    </main>
  );
}
