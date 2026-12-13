import { IconChevronLeft, IconChevronLeftPipe, IconChevronRight, IconChevronRightPipe } from "@tabler/icons-react";
import { Link, useRouter } from "@tanstack/react-router";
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

export function PageSteps({
  label,
  page,
  pageCount,
  className,
}: {
  label: string;
  page: number;
  pageCount: number;
  className?: string;
}) {
  const router = useRouter();

  const getHref = (target: number) =>
    router.buildLocation({ to: ".", search: (prev) => ({ ...prev, page: target }) }).publicHref;

  const stepLink = ({ href: _href, ...props }: ComponentProps<"a">, state: { page: number; disabled: boolean }) => (
    <Link
      {...props}
      to="."
      activeOptions={{ exact: true }}
      search={(prev) => ({ ...prev, page: state.page })}
      replace
      disabled={state.disabled}
    />
  );

  return (
    <Pagination aria-label={label} page={page} pageCount={pageCount} getHref={getHref} className={className}>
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
  );
}
