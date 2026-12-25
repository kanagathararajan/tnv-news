import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { SearchBar } from '../../components/common/SearchBar';
import { ArticleCard } from '../../components/news/ArticleCard';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { EmptyState } from '../../components/common/States';
import { getDistrictName } from '../../mock/districts';
import { ALL_NEWS_CATEGORY } from '../../styles/theme';
import {
  SortOption,
  filterArticles,
  getAvailableYears,
  sortArticles,
} from '../../utils/newsLogic';

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const { articles, selectedCategory, setSelectedCategory } = useApp();

  // Keep input and results in sync when URL ?q= changes (Header search, links, Back/Forward)
  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const approvedArticles = useMemo(
    () => articles.filter((a) => a.status === 'approved'),
    [articles],
  );

  const availableYears = useMemo(
    () => getAvailableYears(approvedArticles),
    [approvedArticles],
  );

  const results = useMemo(() => {
    const filtered = filterArticles(
      approvedArticles,
      {
        category: selectedCategory,
        month: selectedMonth,
        year: selectedYear,
        query,
      },
      getDistrictName,
    );
    return sortArticles(filtered, sortBy);
  }, [approvedArticles, selectedCategory, selectedMonth, selectedYear, query, sortBy]);

  const hasFilters =
    Boolean(query.trim()) ||
    selectedCategory !== ALL_NEWS_CATEGORY ||
    selectedMonth !== 'all' ||
    selectedYear !== 'all';

  const handleClearFilters = () => {
    setQuery('');
    setSearchParams({}, { replace: true });
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4 border-b border-[#DCE2D9] dark:border-[#2B332C] pb-5">
        <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
          Search Archive
        </h1>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SearchBar
            value={query}
            onChange={(val) => {
              setQuery(val);
              setSearchParams(val ? { q: val } : {}, { replace: true });
            }}
            placeholder="Search headlines, districts, categories, or authors…"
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
            selectedCategory={selectedCategory}
            onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
          />
        </div>
        {query.trim() && (
          <p className="text-xs text-[#556357] dark:text-[#9FAEA1]">
            Showing matches for “{query.trim()}”
          </p>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState
          title="No matching articles"
          description="Try searching by district name (e.g. Chennai, Coimbatore, Madurai), or clearing the category and publication date filters."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#063F22] hover:bg-[#042915] text-white cursor-pointer"
              >
                Clear Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map((art) => (
            <ArticleCard key={art.id} article={art} />
          ))}
        </div>
      )}
    </div>
  );
}
