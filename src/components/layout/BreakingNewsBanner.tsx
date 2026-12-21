import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function BreakingNewsBanner() {
  const { breakingNews } = useApp();

  if (!breakingNews.isActive) return null;

  const targetHref = breakingNews.articleId
    ? `/article/${breakingNews.articleId}`
    : '/breaking';

  return (
    <div
      className="bg-[#0F2417] dark:bg-[#0C1911] border-b border-[#FACC15]/40 text-white"
      role="region"
      aria-label="Breaking News Alert"
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-2 flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 shrink-0 px-2 py-0.5 rounded-sm bg-[#DC2626] text-white text-[11px] font-bold tracking-wider">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-live-pulse" aria-hidden="true" />
          BREAKING
        </span>
        <span className="text-[#FACC15]/60 hidden sm:inline shrink-0" aria-hidden="true">
          |
        </span>
        <Link
          to={targetHref}
          className="text-xs sm:text-sm font-medium text-white/95 hover:text-[#FACC15] transition-colors truncate flex-1 min-w-0"
        >
          {breakingNews.headline}
        </Link>
        <Link
          to="/breaking"
          className="hidden md:inline-flex items-center gap-1 text-xs font-semibold text-[#FACC15] hover:underline shrink-0 whitespace-nowrap"
        >
          Breaking News
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
