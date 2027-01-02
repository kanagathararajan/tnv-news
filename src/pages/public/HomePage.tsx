import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HeroCarousel } from '../../components/news/HeroCarousel';
import { ARTICLE_GRID_CLASS, ArticleCard } from '../../components/news/ArticleCard';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { GENERAL_DISTRICT_ID } from '../../mock/districts';
import { DistrictMapOutline } from '../../components/common/DistrictMapOutline';
import { EmptyState, LoadingSkeleton } from '../../components/common/States';
import { ALL_NEWS_CATEGORY } from '../../styles/theme';
import {
  SortOption,
  dedupeArticlesById,
  filterArticles,
  getAvailableYears,
  getFeaturedArticles,
  getLatestDispatches,
  getTopStories,
  sortArticles,
  sortArticlesByLatest,
} from '../../utils/newsLogic';

export function HomePage() {
  const { articles, isHydrating, selectedCategory, setSelectedCategory } = useApp();
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  // Rolling clock refreshes every minute so >24h articles/likes age out automatically
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const approvedArticles = useMemo(
    () => dedupeArticlesById(articles.filter((a) => a.status === 'approved')),
    [articles],
  );

  const availableYears = useMemo(
    () => getAvailableYears(approvedArticles),
    [approvedArticles],
  );

  // 1. Featured News: strictly Super Admin manual selection (approved only)
  const featuredArticles = useMemo(
    () => getFeaturedArticles(articles),
    [articles],
  );

  // 2. Top Stories: strictly Super Admin manual selection (independent of Featured)
  const topStories = useMemo(
    () => getTopStories(articles),
    [articles],
  );

  // 3. Latest Dispatches: strictly approved articles published within the last 24 hours
  const latestDispatches = useMemo(
    () => getLatestDispatches(articles, now),
    [articles, now],
  );

  // What's Happening in TN — clean selection of published articles across Tamil Nadu
  const whatsHappeningArticles = useMemo(
    () => sortArticlesByLatest(approvedArticles).slice(0, 6),
    [approvedArticles],
  );

  // Category-focused view when user picks a specific category in Header
  const filteredCategoryArticles = useMemo(() => {
    const matched = filterArticles(approvedArticles, {
      category: selectedCategory,
      month: selectedMonth,
      year: selectedYear,
    });
    return sortArticles(matched, sortBy);
  }, [approvedArticles, selectedCategory, selectedMonth, selectedYear, sortBy]);

  const handleClearAllFilters = () => {
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  const isCategoryView = selectedCategory !== ALL_NEWS_CATEGORY;
  const displayCategoryLabel =
    selectedCategory === 'Natural Disasters' ? 'Disaster & Relief' : selectedCategory;

  if (isHydrating) {
    return <LoadingSkeleton rows={5} />;
  }

  if (isCategoryView) {
    return (
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-[#064B2F] dark:border-[#F5C400] pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#064B2F] dark:text-[#F5C400]">
              Category Edition
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#141A15] dark:text-white mt-0.5">
              {displayCategoryLabel}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] bg-white dark:bg-[#161C18] hover:bg-[#064B2F] hover:text-white dark:hover:bg-[#F5C400] dark:hover:text-[#003D26] transition-colors whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            Back to All News
          </button>
        </div>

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
          selectedCategory={displayCategoryLabel}
          onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
        />

        {filteredCategoryArticles.length === 0 ? (
          <EmptyState
            title={`No ${displayCategoryLabel.toLowerCase()} articles match these filters`}
            description="Try adjusting the month or year filter, or return to All News to browse every published dispatch."
            action={
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className={ARTICLE_GRID_CLASS}>
            {filteredCategoryArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </section>
    );
  }

  const dispatchGridArticles = latestDispatches.slice(0, 6);

  return (
    <div className="space-y-12">
      <h1 className="sr-only">TNV News — Tamil Nadu Volunteers Digital Edition</h1>
      {/* Main editorial split: Featured Hero + Latest Dispatches | Top Stories */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_328px] gap-7 items-start">
        <div className="min-w-0 space-y-8">
          {/* 1. Featured News Hero Carousel */}
          <HeroCarousel articles={featuredArticles} />

          {/* 2. Latest Dispatches (rolling 24h) — mixed lead + editorial card rhythm */}
          <section
            aria-labelledby="latest-dispatches-heading"
            className="space-y-5 border-t-2 border-[#064B2F] dark:border-[#F5C400] pt-3.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2
                  id="latest-dispatches-heading"
                  className="font-serif text-[23px] sm:text-[25px] font-bold text-[#141A15] dark:text-white tracking-tight"
                >
                  Latest Dispatches
                </h2>
                <p className="text-xs text-[#626B64] dark:text-[#9CA89E] mt-0.5">
                  Published in the last 24 hours across Tamil Nadu
                </p>
              </div>

              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline whitespace-nowrap"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {latestDispatches.length === 0 ? (
              <EmptyState
                title={
                  approvedArticles.length === 0
                    ? 'No articles available.'
                    : 'No articles published in the last 24 hours'
                }
                description={
                  approvedArticles.length === 0
                    ? 'Published dispatches will appear here once articles are submitted and approved.'
                    : 'Latest Dispatches automatically displays only approved stories published within the rolling previous 24 hours. Explore older coverage in the archive.'
                }
                action={
                  approvedArticles.length > 0 ? (
                    <Link
                      to="/search"
                      className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
                    >
                      Browse Full Archive
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className={ARTICLE_GRID_CLASS}>
                {dispatchGridArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Crisp flat editorial Top Stories column */}
        <aside
          aria-labelledby="top-stories-heading"
          className="w-full xl:sticky xl:top-[82px]"
        >
          <div className="bg-white dark:bg-[#161C18] border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-5">
            <div className="flex items-baseline justify-between gap-2 pb-3 mb-1 border-b border-[#EAE4D7] dark:border-[#263029]">
              <h2
                id="top-stories-heading"
                className="font-serif text-[21px] font-bold text-[#141A15] dark:text-white tracking-tight"
              >
                Top Stories
              </h2>
              <Link
                to="/search"
                className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline whitespace-nowrap"
              >
                View All
              </Link>
            </div>

            {topStories.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#626B64] dark:text-[#9CA89E]">
                No Top Stories selected yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EAE4D7] dark:divide-[#263029]">
                {topStories.map((article) => (
                  <ArticleCard key={article.id} article={article} variant="topStory" />
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Below-the-fold: What's Happening in TN (clean selection + View All only, no Sort/Filter) */}
      <section
        aria-labelledby="whats-happening-heading"
        className="space-y-5 pt-4 border-t-2 border-[#064B2F] dark:border-[#F5C400]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="whats-happening-heading"
            className="font-serif text-2xl font-bold text-[#141A15] dark:text-white tracking-tight inline-flex flex-wrap items-center gap-2.5"
          >
            <span>What's Happening in TN</span>
            <DistrictMapOutline
              districtId={GENERAL_DISTRICT_ID}
              size={38}
              strokeWidth={1.5}
              className="text-[#064B2F] dark:text-[#7CE0A0]"
            />
          </h2>
          <Link
            to="/general"
            onClick={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] bg-white dark:bg-[#161C18] hover:bg-[#064B2F] hover:text-white dark:hover:bg-[#F5C400] dark:hover:text-[#003D26] transition-colors whitespace-nowrap"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {whatsHappeningArticles.length === 0 ? (
          <EmptyState
            title="No articles available."
            description="Approved dispatches from across Tamil Nadu will appear here once published."
          />
        ) : (
          <div className={ARTICLE_GRID_CLASS}>
            {whatsHappeningArticles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
