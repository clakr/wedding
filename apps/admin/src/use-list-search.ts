import type { SortingState, Updater } from "@tanstack/react-table";
import { useCallback, useState } from "react";

type ListSearch = { q: string; sort: string; page: number; size: number };

type SortCodec = {
  toSorting: (sort: string) => SortingState;
  fromSorting: (sorting: SortingState) => string;
};

export function useListSearch<S extends ListSearch>({
  search,
  sort,
  update,
}: {
  search: S;
  sort: SortCodec;
  update: (change: (prev: S) => S) => void;
}) {
  const [query, setQuery] = useState(search.q);

  const changeQuery = (value: string) => {
    setQuery(value);
    const q = value.trim();
    update((prev) => ({ ...prev, q, page: 1 }));
  };

  const changeSorting = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sort.toSorting(search.sort)) : updater;
    update((prev) => ({ ...prev, sort: sort.fromSorting(next), page: 1 }));
  };

  const changePage = useCallback(
    (page: number) => update((prev) => ({ ...prev, page })),
    [update],
  );

  const changeSize = (size: number) => update((prev) => ({ ...prev, size, page: 1 }));

  return { query, changeQuery, changeSorting, changePage, changeSize };
}
