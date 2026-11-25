import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '../../../shared/ui';

interface LeadPaginationProps {
  filteredLeadsCount: number;
  safePage: number;
  totalPages: number;
  pageSize: number;
  onChangePageSize: (size: number) => void;
  onChangePage: (page: number) => void;
}

export const LeadPagination: React.FC<LeadPaginationProps> = ({
  filteredLeadsCount,
  safePage,
  totalPages,
  pageSize,
  onChangePageSize,
  onChangePage,
}) => {
  return (
    <Card
      noPadding
      className="p-3.5 space-y-3 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"
    >
      <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 text-xs text-[#667085]">
        <span>
          Showing {filteredLeadsCount ? (safePage - 1) * pageSize + 1 : 0}–
          {Math.min(safePage * pageSize, filteredLeadsCount)} of{' '}
          {filteredLeadsCount.toLocaleString()} leads
        </span>
        <select
          aria-label="Leads per page"
          value={pageSize}
          onChange={(event) => onChangePageSize(Number(event.target.value))}
          className="border border-[#DCE1EE] bg-white rounded-[5px] px-2 py-1.5 text-[#18213D] text-xs focus:outline-none focus:ring-2 focus:ring-[#6558DC]"
        >
          <option value={8}>8 / page</option>
          <option value={15}>15 / page</option>
          <option value={50}>50 / page</option>
        </select>
      </div>
      <nav
        aria-label="Lead pages"
        className="flex items-center justify-between sm:justify-start gap-2 text-xs"
      >
        <button
          type="button"
          aria-label="Previous page"
          onClick={() => onChangePage(Math.max(1, safePage - 1))}
          disabled={safePage === 1}
          className="h-10 sm:h-8 w-10 sm:w-8 inline-flex items-center justify-center border border-[#DCE1EE] bg-white rounded-[5px] text-[#18213D] hover:bg-[#F6F7FC] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="sm:hidden text-[#667085]">
          Page <strong className="text-[#18213D]">{safePage}</strong> of {totalPages}
        </span>
        <div className="hidden sm:flex items-center gap-1">
          {Array.from(
            { length: Math.min(5, totalPages) },
            (_, index) => Math.max(1, Math.min(safePage - 2, totalPages - 4)) + index
          ).map((page) => (
            <button
              key={page}
              type="button"
              aria-label={`Page ${page}`}
              aria-current={safePage === page ? 'page' : undefined}
              onClick={() => onChangePage(page)}
              className={`h-8 min-w-8 px-2 rounded-[5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC] ${
                safePage === page
                  ? 'bg-[#6558DC] text-white'
                  : 'bg-white text-[#18213D] border border-[#DCE1EE] hover:bg-[#F6F7FC]'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Next page"
          onClick={() => onChangePage(Math.min(totalPages, safePage + 1))}
          disabled={safePage === totalPages}
          className="h-10 sm:h-8 w-10 sm:w-8 inline-flex items-center justify-center border border-[#DCE1EE] bg-white rounded-[5px] text-[#18213D] hover:bg-[#F6F7FC] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558DC]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>
    </Card>
  );
};
