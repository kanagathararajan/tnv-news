import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { ArticleCard } from '../../components/news/ArticleCard';
import { SearchBar } from '../../components/common/SearchBar';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { EmptyState } from '../../components/common/States';
import {
  SortOption,
  filterArticles,
  getAvailableYears,
  sortArticles,
} from '../../utils/newsLogic';

export function GeneralNewsPage() {
  const { articles } = useApp();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  // Include ALL approved and published articles across all 35 districts,
  // statewide general news, and every news category (exclude pending/rejected).
  const baseArticles = useMemo(
    () => articles.filter((a) => a.status === 'approved'),
    [articles],
  );

  const availableYears = useMemo(
    () => getAvailableYears(baseArticles),
    [baseArticles],
  );

  const displayedArticles = useMemo(() => {
    const filtered = filterArticles(
      baseArticles,
      {
        month: selectedMonth,
        year: selectedYear,
        query,
      },
      getDistrictName,
    );
    return sortArticles(filtered, sortBy);
  }, [baseArticles, selectedMonth, selectedYear, query, sortBy]);

  const showLeadHorizontal =
    !query.trim() &&
    selectedMonth === 'all' &&
    selectedYear === 'all' &&
    sortBy === 'latest' &&
    displayedArticles.length > 1;

  const hasFilters =
    Boolean(query.trim()) ||
    selectedMonth !== 'all' ||
    selectedYear !== 'all';

  const handleClearFilters = () => {
    setQuery('');
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  return (
    <div className="space-y-7">
      <div className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-[3px] border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-6">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#141A15] dark:text-white tracking-tight">
          What's Happening in TN
        </h1>
      </div>

      {/* Search + Sort By (4 options) + Month/Year Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search What's Happening in TN…"
          className="w-full lg:max-w-md"
        />

        <NewsFilterBar
          sortBy={sortBy}
          onSortChange={setSortBy}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          availableYears={availableYears}
          onApplyDateFilter={(m, y) => {
            setSelectedMonth(m);
            setSelectedYear(y);
          }}
          onClearDateFilter={() => {
            setSelectedMonth('all');
            setSelectedYear('all');
          }}
        />
      </div>

      {displayedArticles.length === 0 ? (
        <EmptyState
          title="No matching Tamil Nadu articles"
          description="Try clearing your search term or publication date filter to see all published news."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
              >
                Clear Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {showLeadHorizontal && (
            <ArticleCard article={displayedArticles[0]} variant="lead" />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(showLeadHorizontal ? displayedArticles.slice(1) : displayedArticles).map((art) => (
              <ArticleCard key={art.id} article={art} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
