import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HeroCarousel } from '../../components/news/HeroCarousel';
import { ArticleCard } from '../../components/news/ArticleCard';
import { NewsFilterBar } from '../../components/news/NewsFilterBar';
import { EmptyState, LoadingSkeleton } from '../../components/common/States';
import { GENERAL_DISTRICT_ID } from '../../mock/districts';
import { ALL_NEWS_CATEGORY } from '../../styles/theme';
import {
  SortOption,
  filterArticles,
  getAvailableYears,
  getEstimatedReadTime,
  getFeaturedArticles,
  getLatestDispatches,
  getTopStories,
  getTrendingArticles,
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
    () => articles.filter((a) => a.status === 'approved'),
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

  // 3. Trending Now: rolling 24-hour active like count descending (tie-break publishedAt desc)
  const trendingArticles = useMemo(
    () => getTrendingArticles(articles, now),
    [articles, now],
  );

  // 4. Latest Dispatches: strictly approved articles published within the last 24 hours
  const latestDispatches = useMemo(
    () => getLatestDispatches(articles, now),
    [articles, now],
  );

  // General Tamil Nadu News (supports Turn 2 Sort By + Month/Year filtering)
  const generalBase = useMemo(
    () =>
      sortArticlesByLatest(
        approvedArticles.filter((a) => a.districtId === GENERAL_DISTRICT_ID),
      ),
    [approvedArticles],
  );

  const filteredGeneral = useMemo(() => {
    const matched = filterArticles(generalBase, {
      month: selectedMonth,
      year: selectedYear,
    });
    return sortArticles(matched, sortBy);
  }, [generalBase, selectedMonth, selectedYear, sortBy]);

  // Category-focused view when user picks a specific category in CategoryNavBar
  const filteredCategoryArticles = useMemo(() => {
    const matched = filterArticles(approvedArticles, {
      category: selectedCategory,
      month: selectedMonth,
      year: selectedYear,
    });
    return sortArticles(matched, sortBy);
  }, [approvedArticles, selectedCategory, selectedMonth, selectedYear, sortBy]);

  const hasDateFilters = selectedMonth !== 'all' || selectedYear !== 'all';

  const handleClearAllFilters = () => {
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  const isCategoryView = selectedCategory !== ALL_NEWS_CATEGORY;

  if (isHydrating) {
    return <LoadingSkeleton rows={5} />;
  }

  return (
    <div className="space-y-12">
      {/* Edition Masthead Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-[#CFD8CE] dark:border-[#2C352E] text-xs text-[#4F5D51] dark:text-[#A4B0A6]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
          <span className="font-semibold text-[#104D2B] dark:text-[#FACC15]">
            Tamil Nadu
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span>35 Operational Districts</span>
        </div>
        <span>Community dispatches across Tamil Nadu</span>
      </div>

      {/* Category-focused view when a specific category is selected */}
      {isCategoryView ? (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
            <div>
              <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
                News Category Edition
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#104D2B] dark:text-white mt-0.5">
                {selectedCategory}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
              className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto"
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
            resultCount={filteredCategoryArticles.length}
            selectedCategory={selectedCategory}
            onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
          />

          {filteredCategoryArticles.length === 0 ? (
            <EmptyState
              title={`No ${selectedCategory.toLowerCase()} articles match these filters`}
              description="Try adjusting the month or year filter, or return to All News to browse every published dispatch."
              action={
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
                >
                  Clear Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCategoryArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* 1. Featured News Hero Carousel (Super Admin editorial selection only) */}
          <HeroCarousel articles={featuredArticles} />

          {/* 2. Top Stories (Super Admin independent selection) + Trending Now (last 24h likes) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-baseline justify-between border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
                    Top Stories
                  </h2>
                  <span className="text-[11px] font-medium text-[#5B6B5E] dark:text-[#9AA89C]">
                    Editorial picks
                  </span>
                </div>
                <Link
                  to="/search"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline whitespace-nowrap"
                >
                  Browse all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {topStories.length === 0 ? (
                <EmptyState
                  title="No Top Stories selected"
                  description="Only published articles manually selected by the Super Admin appear in Top Stories."
                />
              ) : (
                <div className="space-y-4">
                  {topStories.map((article) => (
                    <ArticleCard key={article.id} article={article} variant="horizontal" />
                  ))}
                </div>
              )}
            </div>

            {/* Trending Now Sidebar Panel (Rolling 24-hour active likes) */}
            <aside className="lg:col-span-4 bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-5">
              <div className="flex items-baseline justify-between pb-3 border-b border-[#DCE2D9] dark:border-[#2B332C]">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
                    Trending Now
                  </h2>
                  <p className="text-[11px] text-[#5B6B5E] dark:text-[#9CA89E]">
                    Most liked in the last 24 hours
                  </p>
                </div>
                <Link
                  to="/trending"
                  className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline shrink-0"
                >
                  Full list
                </Link>
              </div>
              {trendingArticles.length === 0 ? (
                <p className="py-6 text-sm text-[#5B6B5E] dark:text-[#9CA89E] text-center">
                  No articles have received likes in the last 24 hours.
                </p>
              ) : (
                <div className="divide-y divide-[#E7ECE5] dark:divide-[#29312B]">
                  {trendingArticles.slice(0, 5).map((art, idx) => (
                    <div key={art.id} className="py-3.5 flex gap-3 items-start group">
                      <span className="font-serif text-2xl font-bold leading-none text-[#176B3A]/45 dark:text-[#FACC15]/60 w-5 shrink-0 tabular-nums pt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#556357] dark:text-[#9CA89E]">
                          <span className="font-semibold text-[#176B3A] dark:text-[#FACC15] truncate">
                            {art.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0">
                            {art.recentLikeCount} {art.recentLikeCount === 1 ? 'like' : 'likes'} (24h)
                          </span>
                        </div>
                        <Link to={`/article/${art.id}`}>
                          <h3 className="mt-1 font-serif text-[15px] font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#176B3A] dark:group-hover:text-[#FACC15] transition-colors line-clamp-2">
                            {art.title}
                          </h3>
                        </Link>
                        <p className="mt-1 text-[11px] text-[#5B6B5E] dark:text-[#9BA79D] truncate">
                          {art.authorName} · {getEstimatedReadTime(art)} min read
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </section>

          {/* 3. Latest Dispatches (Strictly published within the rolling last 24 hours) */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
                  Latest Dispatches
                </h2>
                <span className="text-[11px] font-medium text-[#5B6B5E] dark:text-[#9AA89C]">
                  Published in the last 24 hours
                </span>
              </div>
              <Link
                to="/search"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline whitespace-nowrap"
              >
                Browse full archive <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {latestDispatches.length === 0 ? (
              <EmptyState
                title="No articles published in the last 24 hours"
                description="Latest Dispatches automatically displays only approved stories published within the rolling previous 24 hours. Explore older coverage in the archive."
                action={
                  <Link
                    to="/search"
                    className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white"
                  >
                    Browse Full Archive
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {latestDispatches.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </section>

          {/* 4. General Tamil Nadu News (full-width balanced grid with Sort By & Month/Year Filter) */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-2">
              <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
                General Tamil Nadu News
              </h2>
              <Link
                to="/general"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline whitespace-nowrap"
              >
                General edition <ArrowRight className="h-3.5 w-3.5" />
              </Link>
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
              resultCount={filteredGeneral.length}
            />

            {filteredGeneral.length === 0 ? (
              <EmptyState
                title="No General Tamil Nadu articles match this date filter"
                description="Clear the month and year filter to view statewide reports."
                action={
                  hasDateFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMonth('all');
                        setSelectedYear('all');
                      }}
                      className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredGeneral.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
