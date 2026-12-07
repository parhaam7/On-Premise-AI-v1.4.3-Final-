'use client';

import React, { useMemo, useState } from 'react';
import { PaginationBar } from '@ds/index.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import {
  DEFAULT_TABLE_PAGE_SIZE,
  paginateItems,
  type PaginationResult,
} from '@shared/index.ts';
import { formatNum } from '../domain/i18n.ts';

export interface UsePaginationReturn<T> extends PaginationResult<T> {
  setPage: React.Dispatch<React.SetStateAction<number>>;
}

export function usePagination<T>(
  items: readonly T[],
  pageSize = DEFAULT_TABLE_PAGE_SIZE
): UsePaginationReturn<T> {
  const [page, setPage] = useState(1);

  const result = useMemo(
    () => paginateItems(items, page, pageSize),
    [items, page, pageSize]
  );

  return {
    ...result,
    setPage,
  };
}

export interface TablePaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize = DEFAULT_TABLE_PAGE_SIZE,
  onPageChange,
  className = '',
}) => {
  const { lang, latinDigits, tr } = useWorkspace();

  return (
    <PaginationBar
      page={page}
      totalPages={totalPages}
      totalItems={totalItems}
      pageSize={pageSize}
      summaryText={tr(
        `Showing ${formatNum(startIndex, lang, latinDigits)}–${formatNum(endIndex, lang, latinDigits)} of ${formatNum(totalItems, lang, latinDigits)}`,
        `نمایش ${formatNum(startIndex, lang, latinDigits)} تا ${formatNum(endIndex, lang, latinDigits)} از ${formatNum(totalItems, lang, latinDigits)}`
      )}
      navLabel={tr('Table pagination', 'صفحه‌بندی جدول')}
      prevLabel={tr('Previous', 'قبلی')}
      prevAriaLabel={tr('Previous page', 'صفحه قبلی')}
      nextLabel={tr('Next', 'بعدی')}
      nextAriaLabel={tr('Next page', 'صفحه بعدی')}
      formatPage={(token) => formatNum(token, lang, latinDigits)}
      formatPageAriaLabel={(token) =>
        tr(`Page ${token}`, `صفحه ${formatNum(token, lang, latinDigits)}`)
      }
      onPageChange={onPageChange}
      className={className}
    />
  );
};
