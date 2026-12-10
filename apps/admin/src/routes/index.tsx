import { IconPlus } from "@tabler/icons-react";
import { createFileRoute, Link, stripSearchParams, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import type { HistoryState } from "@tanstack/react-router";
import type { SortingState, Updater } from "@tanstack/react-table";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldError, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@wedding/ui/components/sheet";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import { useCallback, useId, useState } from "react";
import { listInvitations } from "../admin-api";
import { InvitationsTable } from "../components/invitations-table";
import { NewInvitationForm } from "../components/new-invitation-form";
import { Route as RootRoute } from "./__root";

const sortParams = ["label", "-label", "guests", "-guests", "created", "-created"] as const;
type SortParam = (typeof sortParams)[number];

const defaultSearch = { q: "", sort: "-created" } satisfies { q: string; sort: SortParam };

const isSortParam = (value: unknown): value is SortParam => sortParams.some((param) => param === value);

/** Reads a URL value leniently: anything unusable falls back instead of failing the route. */
const lenient = <S extends Schema.Top>(target: S, parse: (value: unknown) => S["Encoded"]) =>
  Schema.Unknown.pipe(
    Schema.decodeTo(target, {
      decode: SchemaGetter.transform(parse),
      encode: SchemaGetter.passthrough(),
    }),
    Schema.withDecodingDefaultKey(Effect.succeed(undefined)),
  );

const SearchParams = Schema.Struct({
  q: lenient(Schema.String, (value) =>
    typeof value === "string" || typeof value === "number" ? String(value).trim() : defaultSearch.q,
  ),
  sort: lenient(Schema.String, (value) => (isSortParam(value) ? value : defaultSearch.sort)),
  new: lenient(Schema.UndefinedOr(Schema.Literal(true)), (value) =>
    value === true || value === "true" ? true : undefined,
  ),
  created: lenient(Schema.UndefinedOr(Schema.Literal(true)), (value) =>
    value === true || value === "true" ? true : undefined,
  ),
});

const toSorting = (sort: string): SortingState =>
  sort.startsWith("-") ? [{ id: sort.slice(1), desc: true }] : [{ id: sort, desc: false }];

const toSortParam = (sorting: SortingState): SortParam => {
  const [first] = sorting;
  const param = first === undefined ? undefined : `${first.desc ? "-" : ""}${first.id}`;
  return isSortParam(param) ? param : defaultSearch.sort;
};

export const Route = createFileRoute("/")({
  validateSearch: Schema.toStandardSchemaV1(SearchParams),
  search: { middlewares: [stripSearchParams({ ...defaultSearch, new: undefined, created: undefined })] },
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

const isOpenedFromList = Schema.is(Schema.Struct({ newInvitationFromList: Schema.Literal(true) }));

/** Marks history state so closing the sheet can go Back; the router's `HistoryState` type can't be extended from this app. */
const openedFromList = { newInvitationFromList: true } as HistoryState;

function Invitations() {
  const invitations = Route.useLoaderData();
  const { q, sort, new: creating, created } = Route.useSearch();
  const { websiteUrl } = RootRoute.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();
  const fromList = useLocation({ select: (location) => isOpenedFromList(location.state) });
  const searchId = useId();
  const [query, setQuery] = useState(q);

  const search = (value: string) => {
    setQuery(value);
    const trimmed = value.trim();
    void navigate({ search: (prev) => ({ ...prev, q: trimmed }), replace: true });
  };

  const changeSorting = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(toSorting(sort)) : updater;
    void navigate({ search: (prev) => ({ ...prev, sort: toSortParam(next) }), replace: true });
  };

  const closeSheet = async ({ listed }: { listed: boolean }) => {
    if (fromList && listed) {
      router.history.back();
    } else {
      await navigate({
        search: (prev) => ({ ...prev, new: undefined, created: listed ? prev.created : true }),
        replace: true,
      });
    }
    await router.invalidate();
  };

  const refresh = useCallback(() => router.invalidate(), [router]);

  const dismissSheet = () => {
    if (fromList) router.history.back();
    else void navigate({ search: (prev) => ({ ...prev, new: undefined }), replace: true });
  };

  return (
    <main className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-medium">Invitations</h1>
        <Button
          render={
            <Link to="/" search={(prev) => ({ ...prev, new: true })} state={openedFromList} />
          }
        >
          <IconPlus data-icon="inline-start" />
          New Invitation
        </Button>
      </div>
      <Field>
        <FieldLabel htmlFor={searchId}>Search by label or Guest name</FieldLabel>
        <Input id={searchId} type="search" value={query} onValueChange={search} />
      </Field>
      {created && (
        <p className="text-xs text-muted-foreground">
          The Invitation was created; it may take a moment to appear.
        </p>
      )}
      <InvitationsTable
        invitations={invitations}
        query={query}
        sorting={toSorting(sort)}
        onSortingChange={changeSorting}
        websiteUrl={websiteUrl}
        onLinkChanged={refresh}
      />
      <Sheet
        open={creating === true}
        onOpenChange={(open) => {
          if (!open) dismissSheet();
        }}
      >
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>New Invitation</SheetTitle>
            <SheetDescription>Add the Guests who share one Invitation.</SheetDescription>
          </SheetHeader>
          <NewInvitationForm onCreated={closeSheet} onCancel={dismissSheet} />
        </SheetContent>
      </Sheet>
    </main>
  );
}
