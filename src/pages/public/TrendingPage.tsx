import { useEffect, useMemo, useState } from 'react';
import { Heart, MessageSquare } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ArticleCard } from '../../components/news/ArticleCard';
import { EmptyState } from '../../components/common/States';
import { getTrendingArticles } from '../../utils/newsLogic';

export function TrendingPage() {
  const { articles, comments } = useApp();
  // Rolling clock refreshes every minute so >24h likes automatically age out
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Automatically ranked strictly by likes received within the rolling last 24 hours
  // (ties break by newest publication date, then article ID)
  const trendingArticles = useMemo(
    () => getTrendingArticles(articles, now, comments),
    [articles, now, comments],
  );

  return (
    <div className="space-y-7">
      <div className="border-b-2 border-[#064B2F] dark:border-[#F5C400] pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#064B2F] dark:text-[#F5C400]">
          Rolling 24-Hour Likes
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#141A15] dark:text-white mt-1">
          Trending News
        </h1>
      </div>

      {trendingArticles.length === 0 ? (
        <EmptyState
          title="No trending articles right now"
          description="Published articles automatically appear here once readers like them within the rolling 24-hour window."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trendingArticles.map((article, idx) => (
            <div key={article.id} className="flex flex-col h-full">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-medium text-[#626B64] dark:text-[#9CA89E] tabular-nums">
                <span className="font-semibold text-[#064B2F] dark:text-[#F5C400] whitespace-nowrap">
                  #{idx + 1} Trending
                </span>
                <div className="flex items-center gap-3 whitespace-nowrap">
                  <span
                    className="inline-flex items-center gap-1"
                    title={`${article.recentLikeCount} likes in the last 24 hours`}
                  >
                    <Heart className="h-3.5 w-3.5 text-[#064B2F] dark:text-[#F5C400]" strokeWidth={1.9} aria-hidden="true" />
                    <span>{article.recentLikeCount} (24h)</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1"
                    title={`${article.commentCount} comments`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#626B64] dark:text-[#9CA89E]" strokeWidth={1.9} aria-hidden="true" />
                    <span>{article.commentCount}</span>
                  </span>
                </div>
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
