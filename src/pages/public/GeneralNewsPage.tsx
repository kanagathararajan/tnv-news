import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { GENERAL_DISTRICT, GENERAL_DISTRICT_ID } from '../../mock/districts';
import { ArticleCard } from '../../components/news/ArticleCard';
import { SearchBar } from '../../components/common/SearchBar';
import { DistrictBellButton } from '../../components/common/DistrictBellButton';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { EmptyState } from '../../components/common/States';
import { ALL_NEWS_CATEGORY } from '../../styles/theme';
import {
  SortOption,
  filterArticles,
  getAvailableYears,
  sortArticles,
} from '../../utils/newsLogic';

export function GeneralNewsPage() {
  const { articles, selectedCategory, setSelectedCategory } = useApp();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  const baseArticles = useMemo(
    () =>
      articles.filter(
        (a) => a.status === 'approved' && a.districtId === GENERAL_DISTRICT_ID,
      ),
    [articles],
  );

  const availableYears = useMemo(
    () =>
      getAvailableYears(
        baseArticles.length > 0
          ? baseArticles
          : articles.filter((a) => a.status === 'approved'),
      ),
    [baseArticles, articles],
  );

  const generalArticles = useMemo(() => {
    const filtered = filterArticles(baseArticles, {
      category: selectedCategory,
      month: selectedMonth,
      year: selectedYear,
      query,
    });
    return sortArticles(filtered, sortBy);
  }, [baseArticles, selectedCategory, selectedMonth, selectedYear, query, sortBy]);

  const showLeadHorizontal =
    !query.trim() &&
    selectedCategory === ALL_NEWS_CATEGORY &&
    selectedMonth === 'all' &&
    selectedYear === 'all' &&
    sortBy === 'latest' &&
    generalArticles.length > 1;

  const hasFilters =
    Boolean(query.trim()) ||
    selectedCategory !== ALL_NEWS_CATEGORY ||
    selectedMonth !== 'all' ||
    selectedYear !== 'all';

  const handleClearFilters = () => {
    setQuery('');
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  return (
    <div className="space-y-7">
      <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 flex items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl min-w-0">
          <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
            Statewide Edition · Separate from 35 District Desks
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#104D2B] dark:text-white">
            {GENERAL_DISTRICT.name}
          </h1>
          <p className="text-sm text-[#4F5D51] dark:text-[#B9C4BB] leading-relaxed">
            {GENERAL_DISTRICT.description}
          </p>
        </div>
        <DistrictBellButton districtId={GENERAL_DISTRICT_ID} />
      </div>

      {/* Search + Sort By + Month/Year Filter */}
      <div className="space-y-4">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search General Tamil Nadu News…"
          className="max-w-xl"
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
          resultCount={generalArticles.length}
          selectedCategory={selectedCategory}
          onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
        />
      </div>

      {generalArticles.length === 0 ? (
        <EmptyState
          title="No matching statewide articles"
          description="Try clearing your search term, category, or publication date filters."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
              >
                Clear Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          {showLeadHorizontal && (
            <ArticleCard article={generalArticles[0]} variant="horizontal" />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(showLeadHorizontal ? generalArticles.slice(1) : generalArticles).map((art) => (
              <ArticleCard key={art.id} article={art} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
