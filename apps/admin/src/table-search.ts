import type { SortingState } from "@tanstack/react-table";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";

export const lenient = <S extends Schema.Top>(target: S, parse: (value: unknown) => S["Encoded"]) =>
  Schema.Unknown.pipe(
    Schema.decodeTo(target, {
      decode: SchemaGetter.transform(parse),
      encode: SchemaGetter.passthrough(),
    }),
    Schema.withDecodingDefaultKey(Effect.succeed(undefined)),
  );

export const searchQuery = (fallback: string) =>
  lenient(Schema.String, (value) =>
    typeof value === "string" || typeof value === "number" ? String(value).trim() : fallback,
  );

export const sortParam = <P extends string>(params: ReadonlyArray<P>, fallback: NoInfer<P>) => {
  const isParam = (value: unknown): value is P => params.some((param) => param === value);
  return {
    schema: lenient(Schema.String, (value) => (isParam(value) ? value : fallback)),
    toSorting: (sort: string): SortingState =>
      sort.startsWith("-") ? [{ id: sort.slice(1), desc: true }] : [{ id: sort, desc: false }],
    fromSorting: (sorting: SortingState): P => {
      const [first] = sorting;
      const param = first === undefined ? undefined : `${first.desc ? "-" : ""}${first.id}`;
      return isParam(param) ? param : fallback;
    },
  };
};

const searchable = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export const matchesAllTerms = (texts: ReadonlyArray<string>, query: string) => {
  const text = searchable(texts.join(" "));
  return searchable(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => text.includes(term));
};

export const pageParam = {
  default: 1,
  schema: lenient(Schema.Number, (value) => {
    const page = typeof value === "string" || typeof value === "number" ? Number(value) : Number.NaN;
    return Number.isInteger(page) && page >= 1 ? page : 1;
  }),
};

export const PAGE_SIZES = [10, 20, 50] as const;

export const DEFAULT_PAGE_SIZE = 20;

export const sizeParam = {
  default: DEFAULT_PAGE_SIZE,
  schema: lenient(Schema.Number, (value) => {
    const size = typeof value === "string" || typeof value === "number" ? Number(value) : Number.NaN;
    return PAGE_SIZES.find((option) => option === size) ?? DEFAULT_PAGE_SIZE;
  }),
};

export const pageCountOf = (total: number, size: number) => Math.max(1, Math.ceil(total / size));

export const pageRange = (total: number, page: number, size: number) => ({
  start: (page - 1) * size + 1,
  end: Math.min(page * size, total),
});
