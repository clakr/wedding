import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@wedding/ui/components/select";
import { PAGE_SIZES, pageRange } from "../table-search";
import { PageSteps } from "./page-steps";

const sizeItems = PAGE_SIZES.map(String);

export function ListFooter({
  noun,
  total,
  page,
  pageCount,
  size,
  onSizeChange,
}: {
  noun: string;
  total: number;
  page: number;
  pageCount: number;
  size: number;
  onSizeChange: (size: number) => void;
}) {
  if (total === 0) return null;

  const { start, end } = pageRange(total, page, size);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-sm whitespace-nowrap text-muted-foreground">
            Rows per page
          </span>
          <Select
            items={sizeItems}
            value={String(size)}
            onValueChange={(value) => {
              const next = PAGE_SIZES.find((option) => String(option) === value);
              if (next !== undefined) onSizeChange(next);
            }}
          >
            <SelectTrigger size="sm" className="w-16" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {sizeItems.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm whitespace-nowrap text-muted-foreground" aria-live="polite">
          {start}–{end} of {total}
        </p>
      </div>
      {pageCount > 1 && (
        <PageSteps
          label={`${noun} pages`}
          page={page}
          pageCount={pageCount}
          className="ml-auto"
        />
      )}
    </div>
  );
}
