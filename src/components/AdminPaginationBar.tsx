'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AdminPaginationBarProps {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

export function AdminPaginationBar({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  itemLabel = 'records',
}: AdminPaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = totalItems === 0 ? 0 : Math.min(totalItems, safePage * pageSize);

  if (totalItems === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs dark:border-white/10 dark:bg-[#090D16]">
      <div className="flex flex-wrap items-center gap-3 text-[#475569] dark:text-[#94A3B8]">
        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
          Showing {startIdx}–{endIdx} of {totalItems} {itemLabel}
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-bold text-[#0F172A] focus:outline-none dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC]"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-bold text-[#0F172A] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Prev</span>
        </button>

        <span className="px-2.5 py-1 font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
          Page {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-bold text-[#0F172A] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#111827] dark:text-[#F8FAFC] dark:hover:bg-[#1E293B]"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
