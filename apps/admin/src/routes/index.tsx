import { IconMailPlus, IconPlugConnectedX, IconPlus, IconRefresh } from "@tabler/icons-react";
import { createFileRoute, Link, stripSearchParams, useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@wedding/ui/components/button";
import { Field, FieldLabel } from "@wedding/ui/components/field";
import { Input } from "@wedding/ui/components/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@wedding/ui/components/sheet";
import { toast } from "@wedding/ui/components/toast";
import * as Schema from "effect/Schema";
import { useCallback, useId } from "react";
import { listInvitations } from "../admin-api";
import { EmptyState } from "../components/empty-state";
import { InvitationsTable } from "../components/invitations-table";
import { LoadFailure } from "../components/load-failure";
import { NewInvitationForm } from "../components/new-invitation-form";
import { lenient, pageParam, searchQuery, sizeParam, sortParam } from "../table-search";
import { useClampedPage } from "../use-clamped-page";
import { useDismissSheet, sheetOpenedFromList } from "../use-dismiss-sheet";
import { useListSearch } from "../use-list-search";
import { Route as RootRoute } from "./__root";

const sort = sortParam(["label", "-label", "guests", "-guests", "created", "-created"], "-created");

const defaultSearch = { q: "", sort: "-created", page: pageParam.default, size: sizeParam.default };

const SearchParams = Schema.Struct({
  q: searchQuery(defaultSearch.q),
  sort: sort.schema,
  page: pageParam.schema,
  size: sizeParam.schema,
  new: lenient(Schema.UndefinedOr(Schema.Literal(true)), (value) =>
    value === true || value === "true" ? true : undefined,
  ),
});

export const Route = createFileRoute("/")({
  validateSearch: Schema.toStandardSchemaV1(SearchParams),
  search: { middlewares: [stripSearchParams({ ...defaultSearch, new: undefined })] },
  loader: () => listInvitations(),
  component: Invitations,
  errorComponent: InvitationsError,
});

function InvitationsError() {
  const router = useRouter();
  return (
    <main className="flex flex-1 flex-col">
      <LoadFailure
        icon={<IconPlugConnectedX />}
        title="Couldn't load the Invitations"
        description="Something went wrong while loading the Invitations. Try again."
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

function Invitations() {
  const invitations = Route.useLoaderData();
  const search = Route.useSearch();
  const creating = search.new;
  const { websiteUrl } = RootRoute.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();
  const searchId = useId();
  const newInvitationLink = <Link to="/" search={(prev) => ({ ...prev, new: true })} state={sheetOpenedFromList} />;
  const update = useCallback(
    (change: (prev: typeof search) => typeof search) => void navigate({ search: change, replace: true }),
    [navigate],
  );
  const { query, changeQuery, changeSorting, changePage, changeSize } = useListSearch({ search, sort, update });
  useClampedPage({ total: invitations.length, size: search.size, page: search.page, onPageChange: changePage });

  const { fromList, dismiss: dismissSheet } = useDismissSheet(() =>
    navigate({ search: (prev) => ({ ...prev, new: undefined }), replace: true }),
  );

  const closeSheet = async ({ listed }: { listed: boolean }) => {
    if (fromList && listed) {
      router.history.back();
    } else {
      await navigate({
        search: (prev) => ({ ...prev, new: undefined }),
        replace: true,
      });
    }
    if (!listed) toast.info("The Invitation was created; it may take a moment to appear.");
    await router.invalidate();
  };

  const refresh = useCallback(() => router.invalidate(), [router]);


  return (
    <main className="flex flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-medium">Invitations</h1>
        <Button render={newInvitationLink}>
          <IconPlus data-icon="inline-start" />
          New Invitation
        </Button>
      </div>
      {invitations.length === 0 ? (
        <EmptyState
          icon={<IconMailPlus />}
          title="No Invitations yet"
          description="Create the first Invitation to give its Guests a Personal link."
          action={
            <Button render={newInvitationLink}>
              <IconPlus data-icon="inline-start" />
              New Invitation
            </Button>
          }
        />
      ) : (
        <>
          <Field>
            <FieldLabel htmlFor={searchId}>Search by label or Guest name</FieldLabel>
            <Input id={searchId} type="search" value={query} onValueChange={changeQuery} />
          </Field>
          <InvitationsTable
            invitations={invitations}
            query={query}
            sorting={sort.toSorting(search.sort)}
            onSortingChange={changeSorting}
            page={search.page}
            size={search.size}
            onPageChange={changePage}
            onSizeChange={changeSize}
            websiteUrl={websiteUrl}
            onLinkChanged={refresh}
            onClearSearch={() => changeQuery("")}
          />
        </>
      )}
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
