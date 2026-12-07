export const DEFAULT_TABLE_PAGE_SIZE = 20;

export interface PaginationResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  hasPagination: boolean;
}

/**
 * Paginates any array with safe page clamping.
 * `hasPagination` is true strictly when `items.length > pageSize` (default 20).
 */
export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = DEFAULT_TABLE_PAGE_SIZE
): PaginationResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize) || DEFAULT_TABLE_PAGE_SIZE);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage) || 1));
  const startOffset = (page - 1) * safePageSize;
  const slice = items.slice(startOffset, startOffset + safePageSize);
  const startIndex = totalItems === 0 ? 0 : startOffset + 1;
  const endIndex = startOffset + slice.length;

  return {
    items: slice,
    page,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    hasPagination: totalItems > safePageSize,
  };
}
