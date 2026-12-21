import { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { MONTH_OPTIONS, SORT_OPTIONS, SortOption } from '../../utils/newsLogic';

interface NewsFilterBarProps {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  selectedMonth: string;
  selectedYear: string;
  availableYears: string[];
  onApplyDateFilter: (month: string, year: string) => void;
  onClearDateFilter: () => void;
  resultCount?: number;
  selectedCategory?: string;
  onResetCategory?: () => void;
}

export function NewsFilterBar({
  sortBy,
  onSortChange,
  selectedMonth,
  selectedYear,
  availableYears,
  onApplyDateFilter,
  onClearDateFilter,
  resultCount,
  selectedCategory,
  onResetCategory,
}: NewsFilterBarProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftMonth, setDraftMonth] = useState(selectedMonth);
  const [draftYear, setDraftYear] = useState(selectedYear);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftMonth(selectedMonth);
    setDraftYear(selectedYear);
  }, [selectedMonth, selectedYear, filterOpen]);

  useEffect(() => {
    if (!filterOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [filterOpen]);

  const hasDateFilter = selectedMonth !== 'all' || selectedYear !== 'all';
  const activeMonthLabel =
    MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label ?? 'All Months';

  const handleApply = () => {
    onApplyDateFilter(draftMonth, draftYear);
    setFilterOpen(false);
  };

  const handleClear = () => {
    setDraftMonth('all');
    setDraftYear('all');
    onClearDateFilter();
    setFilterOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Left: result summary & active filter indicator */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#556357] dark:text-[#9FAEA1]">
        {typeof resultCount === 'number' && (
          <span className="font-mono tabular-nums">
            {resultCount} {resultCount === 1 ? 'report' : 'reports'}
          </span>
        )}
        {selectedCategory && selectedCategory !== 'All News' && (
          <span className="inline-flex items-center gap-1 font-medium text-[#104D2B] dark:text-[#FACC15]">
            <span aria-hidden="true">·</span>
            <span>{selectedCategory}</span>
            {onResetCategory && (
              <button
                type="button"
                onClick={onResetCategory}
                aria-label={`Clear ${selectedCategory} category`}
                className="p-0.5 hover:text-[#B91C1C] cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        )}
        {hasDateFilter && (
          <span className="inline-flex items-center gap-1 font-medium text-[#104D2B] dark:text-[#FACC15]">
            <span aria-hidden="true">·</span>
            <span>
              {selectedMonth !== 'all' ? activeMonthLabel : 'All Months'}
              {selectedYear !== 'all' ? ` ${selectedYear}` : ''}
            </span>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear date filter"
              className="p-0.5 hover:text-[#B91C1C] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>

      {/* Right: Sort By (4 options) + Filter button */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-2">
          <label
            htmlFor="news-sort-select"
            className="text-xs font-semibold text-[#4F5D51] dark:text-[#A4B0A6] whitespace-nowrap"
          >
            Sort By:
          </label>
          <select
            id="news-sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="h-9 px-2.5 text-xs sm:text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15] cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative" ref={panelRef}>
          <button
            type="button"
            onClick={() => setFilterOpen((prev) => !prev)}
            aria-expanded={filterOpen}
            aria-label="Filter articles by month and year"
            className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs sm:text-sm font-semibold rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
              hasDateFilter || filterOpen
                ? 'bg-[#E5F2E9] dark:bg-[#193524] border-[#176B3A] dark:border-[#FACC15] text-[#104D2B] dark:text-[#FACC15]'
                : 'bg-white dark:bg-[#1E241F] border-[#CFD8CE] dark:border-[#344036] text-[#2C3A2F] dark:text-[#DCE4DD] hover:border-[#176B3A]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter
          </button>

          {filterOpen && (
            <div
              role="dialog"
              aria-label="Filter by publication date"
              className="absolute right-0 mt-2 w-[270px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1A1E1B] border border-[#CFD8CE] dark:border-[#344036] rounded-sm shadow-xl z-30 p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-[#E5EBE3] dark:border-[#2A332C] pb-2">
                <span className="text-xs font-bold text-[#104D2B] dark:text-white">
                  Filter by Publication Date
                </span>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label="Close filter panel"
                  className="p-0.5 text-[#5E6D61] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="filter-month" className="block text-xs font-semibold text-[#3C4B3E] dark:text-[#C5CFC7]">
                  Month
                </label>
                <select
                  id="filter-month"
                  value={draftMonth}
                  onChange={(e) => setDraftMonth(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="filter-year" className="block text-xs font-semibold text-[#3C4B3E] dark:text-[#C5CFC7]">
                  Year
                </label>
                <select
                  id="filter-year"
                  value={draftYear}
                  onChange={(e) => setDraftYear(e.target.value)}
                  className="w-full h-9 px-2.5 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex-1 h-9 text-xs font-semibold rounded-sm border border-[#CFD8CE] dark:border-[#39423A] text-[#3C4B3E] dark:text-[#D1DBD3] hover:bg-[#F2F5F0] dark:hover:bg-[#252D26] cursor-pointer"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="flex-1 h-9 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
