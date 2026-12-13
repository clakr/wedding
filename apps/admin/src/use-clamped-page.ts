import { useEffect } from "react";
import { pageCountOf } from "./table-search";

export function useClampedPage({
  total,
  size,
  page,
  onPageChange,
}: {
  total: number;
  size: number;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const pageCount = pageCountOf(total, size);
  const currentPage = Math.min(page, pageCount);

  useEffect(() => {
    if (page !== currentPage) onPageChange(currentPage);
  }, [page, currentPage, onPageChange]);

  return { pageCount, currentPage };
}
