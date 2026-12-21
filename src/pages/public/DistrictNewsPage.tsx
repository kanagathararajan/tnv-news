import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictBySlug, OPERATIONAL_DISTRICTS } from '../../mock/districts';
import { ArticleCard } from '../../components/news/ArticleCard';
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

export function DistrictNewsPage() {
  const { slug = 'chennai' } = useParams();
  const { articles, selectedCategory, setSelectedCategory } = useApp();
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  const district = getDistrictBySlug(slug);

  const districtArticles = useMemo(() => {
    if (!district) return [];
    return articles.filter(
      (a) => a.status === 'approved' && a.districtId === district.id,
    );
  }, [articles, district]);

  const availableYears = useMemo(
    () => getAvailableYears(districtArticles.length > 0 ? districtArticles : articles.filter((a) => a.status === 'approved')),
    [districtArticles, articles],
  );

  const displayedArticles = useMemo(() => {
    const base = featuredOnly
      ? districtArticles.filter((a) => a.isFeatured)
      : districtArticles;
    const filtered = filterArticles(base, {
      category: selectedCategory,
      month: selectedMonth,
      year: selectedYear,
    });
    return sortArticles(filtered, sortBy);
  }, [districtArticles, featuredOnly, selectedCategory, selectedMonth, selectedYear, sortBy]);

  const hasFilters =
    featuredOnly ||
    selectedCategory !== ALL_NEWS_CATEGORY ||
    selectedMonth !== 'all' ||
    selectedYear !== 'all';

  const handleClearFilters = () => {
    setFeaturedOnly(false);
    setSelectedCategory(ALL_NEWS_CATEGORY);
    setSelectedMonth('all');
    setSelectedYear('all');
    setSortBy('latest');
  };

  if (!district) {
    return (
      <EmptyState
        title="District not found"
        description="Please pick one of the 35 Tamil Nadu districts from the sidebar dropdown."
        action={
          <Link
            to="/district/chennai"
            className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white"
          >
            Go to Chennai News
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-7">
      {/* District masthead */}
      <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 flex items-start justify-between gap-4">
        <div className="space-y-2 max-w-2xl min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{district.region} Zone · District Edition</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#104D2B] dark:text-white headline-balance">
            {district.name} News
          </h1>
          <p className="text-sm text-[#4F5D51] dark:text-[#B9C4BB] leading-relaxed">
            {district.description}
          </p>
        </div>
        <DistrictBellButton districtId={district.id} />
      </div>

      {/* View toggle + Sort By + Date Filter */}
      <div className="space-y-4 border-b border-[#DCE2D9] dark:border-[#2B332C] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-1 bg-[#EBF0E9] dark:bg-[#1E241F] p-1 rounded-sm"
            role="tablist"
            aria-label="District edition view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!featuredOnly}
              onClick={() => setFeaturedOnly(false)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                !featuredOnly
                  ? 'bg-white dark:bg-[#104D2B] text-[#104D2B] dark:text-[#FACC15] shadow-xs'
                  : 'text-[#4F5D51] dark:text-[#A9B5AB] hover:text-[#104D2B] dark:hover:text-white'
              }`}
            >
              All Reports
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={featuredOnly}
              onClick={() => setFeaturedOnly(true)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                featuredOnly
                  ? 'bg-white dark:bg-[#104D2B] text-[#104D2B] dark:text-[#FACC15] shadow-xs'
                  : 'text-[#4F5D51] dark:text-[#A9B5AB] hover:text-[#104D2B] dark:hover:text-white'
              }`}
            >
              Featured
            </button>
          </div>
          <span className="text-xs font-mono text-[#5B6B5E] dark:text-[#9AA89C] tabular-nums">
            {districtArticles.length} total in {district.name}
          </span>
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
          resultCount={displayedArticles.length}
          selectedCategory={selectedCategory}
          onResetCategory={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
        />
      </div>

      {/* Articles grid */}
      {displayedArticles.length === 0 ? (
        <EmptyState
          title={
            hasFilters
              ? `No matching articles in ${district.name}`
              : `No articles published in ${district.name} yet`
          }
          description={
            hasFilters
              ? 'Try clearing your category, date, or featured filter to see more district coverage.'
              : 'Volunteers can submit stories for this district, or browse active reports across nearby Tamil Nadu districts below.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <div className="flex flex-wrap justify-center gap-2">
                {OPERATIONAL_DISTRICTS.filter((d) =>
                  ['chennai', 'coimbatore', 'madurai', 'nilgiris', 'tiruchirappalli', 'thanjavur'].includes(d.id),
                ).map((d) => (
                  <Link
                    key={d.id}
                    to={`/district/${d.slug}`}
                    className="px-3 py-1.5 text-xs font-semibold rounded-sm border border-[#C6D1C4] dark:border-[#39423A] text-[#104D2B] dark:text-[#FACC15] hover:bg-[#EFF4ED] dark:hover:bg-[#232B24]"
                  >
                    {d.name}
                  </Link>
                ))}
              </div>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedArticles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
