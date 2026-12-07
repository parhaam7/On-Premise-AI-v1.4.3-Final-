'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DEFAULT_TABLE_PAGE_SIZE } from '@shared/index.ts';

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  summaryText: string;
  navLabel?: string;
  prevLabel?: string;
  prevAriaLabel?: string;
  nextLabel?: string;
  nextAriaLabel?: string;
  formatPage?: (pageNum: number) => string;
  formatPageAriaLabel?: (pageNum: number) => string;
  onPageChange: (page: number) => void;
  className?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  totalItems,
  pageSize = DEFAULT_TABLE_PAGE_SIZE,
  summaryText,
  navLabel = 'Table pagination',
  prevLabel = 'Previous',
  prevAriaLabel = 'Previous page',
  nextLabel = 'Next',
  nextAriaLabel = 'Next page',
  formatPage = (n) => String(n),
  formatPageAriaLabel = (n) => `Page ${n}`,
  onPageChange,
  className = '',
}) => {
  if (totalItems <= pageSize) return null;

  const pageTokens = buildPageNumbers(page, totalPages);

  return (
    <div
      data-testid="table-pagination"
      className={`flex flex-wrap items-center justify-between gap-3 border-t border-[var(--apple-separator)] px-4 py-2.5 text-xs ${className}`}
    >
      <div className="text-[11.5px] text-[var(--apple-text-muted)] tabular-nums">
        {summaryText}
      </div>

      <nav aria-label={navLabel} className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label={prevAriaLabel}
          className="apple-toolbar-btn h-7.5 px-2.5 text-[11.5px] font-medium text-[var(--apple-text)] disabled:pointer-events-none disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          <span className="hidden sm:inline">{prevLabel}</span>
        </button>

        {pageTokens.map((token, idx) =>
          token === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="select-none px-1.5 text-[var(--apple-text-muted)]"
            >
              …
            </span>
          ) : (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              aria-current={token === page ? 'page' : undefined}
              aria-label={formatPageAriaLabel(token)}
              className={`apple-chip min-w-[28px] rounded-full px-2 py-1 text-[11.5px] font-medium tabular-nums ${
                token === page
                  ? 'border border-[var(--apple-blue-border)] bg-[var(--apple-blue-tint)] font-semibold text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]'
                  : 'text-[var(--apple-text-secondary)] hover:bg-[var(--apple-fill-quaternary)] hover:text-[var(--apple-text)]'
              }`}
            >
              {formatPage(token)}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label={nextAriaLabel}
          className="apple-toolbar-btn h-7.5 px-2.5 text-[11.5px] font-medium text-[var(--apple-text)] disabled:pointer-events-none disabled:opacity-35"
        >
          <span className="hidden sm:inline">{nextLabel}</span>
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </button>
      </nav>
    </div>
  );
};
