import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ArticleCard } from '../../components/news/ArticleCard';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { EmptyState } from '../../components/common/States';
import { ALL_NEWS_CATEGORY } from '../../styles/theme';
import {
  SortOption,
  filterArticles,
  getAvailableYears,
  getTrendingArticles,
  sortArticles,
} from '../../utils/newsLogic';

export function TrendingPage() {
  const { articles, selectedCategory, setSelectedCategory } = useApp();
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [sortTouched, setSortTouched] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  // Rolling clock refreshes every minute so >24h likes automatically age out
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Same rolling 24-hour active-like ranking logic used by Homepage Trending Now
  const trendingBase = useMemo(
    () => getTrendingArticles(articles, now),
    [articles, now],
  );

  const availableYears = useMemo(
    () =>
      getAvailableYears(
        trendingBase.length > 0
          ? trendingBase
          : articles.filter((a) => a.status === 'approved'),
      ),
    [trendingBase, articles],
  );

  const displayedTrending = useMemo(() => {
    const filteredIds = new Set(
      filterArticles(trendingBase, {
        category: selectedCategory,
        month: selectedMonth,
        year: selectedYear,
      }).map((a) => a.id),
    );
    const matching = trendingBase.filter((a) => filteredIds.has(a.id));
    if (!sortTouched) {
      // Preserve descending 24-hour recent-like ranking by default
      return matching;
    }
    const sortedIds = sortArticles(matching, sortBy).map((a) => a.id);
    const byId = new Map(matching.map((a) => [a.id, a]));
    return sortedIds.map((id) => byId.get(id)!);
  }, [trendingBase, selectedCategory, selectedMonth, selectedYear, sortBy, sortTouched]);

  const hasFilters =
    selectedCategory !== ALL_NEWS_CATEGORY ||
    selectedMonth !== 'all' ||
    selectedYear !== 'all' ||
    sortTouched;

  const handleClearFilters = () => {
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
    setSortTouched(false);
  };

  return (
    <div className="space-y-7">
      <div className="border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-4">
        <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
          Rolling 24-Hour Reader Activity
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#104D2B] dark:text-white mt-1">
          Trending News
        </h1>
        <p className="text-sm text-[#4F5D51] dark:text-[#B4C0B6] mt-1">
          Published articles ranked by active likes received within the previous 24 hours. Articles with zero recent likes are excluded; ties break by newest publication time.
        </p>
      </div>

      <NewsFilterBar
        sortBy={sortBy}
        onSortChange={(next) => {
          setSortBy(next);
          setSortTouched(true);
        }}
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
        resultCount={displayedTrending.length}
        selectedCategory={selectedCategory}
        onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
      />

      {displayedTrending.length === 0 ? (
        <EmptyState
          title={
            trendingBase.length === 0
              ? 'No trending articles in the last 24 hours'
              : 'No trending articles match these filters'
          }
          description={
            trendingBase.length === 0
              ? 'Articles automatically appear here once readers like them within the rolling 24-hour window.'
              : 'Clear the category or publication date filter to see all trending stories.'
          }
          action={
            hasFilters && trendingBase.length > 0 ? (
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedTrending.map((article, idx) => (
            <div key={article.id} className="flex flex-col h-full">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#556357] dark:text-[#9CA89E] tabular-nums">
                <span className="font-semibold text-[#104D2B] dark:text-[#FACC15]">
                  {!sortTouched ? `#${idx + 1} Trending` : 'Trending'}
                </span>
                <span>
                  {article.recentLikeCount} {article.recentLikeCount === 1 ? 'like' : 'likes'} in last 24h
                </span>
              </div>
              <div className="flex-1">
                <ArticleCard article={article} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
