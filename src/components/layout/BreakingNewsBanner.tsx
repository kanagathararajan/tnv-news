import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatKolkataDate, getAuthorizedBreakingNewsArticle } from '../../utils/newsLogic';

export function BreakingNewsBanner() {
  const { breakingNews, articles } = useApp();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeBreakingArticle = getAuthorizedBreakingNewsArticle(breakingNews, articles);
  const targetHref = activeBreakingArticle
    ? `/article/${activeBreakingArticle.id}`
    : '/breaking';

  const dateText = formatKolkataDate(now, true);
  const fullDateText = formatKolkataDate(now, false);

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-5 border-b border-[#DCD6C8] dark:border-[#2A332C]"
      role="region"
      aria-label="Breaking news and current date"
    >
      {/* Left: Crisp rectangular Breaking News label + headline (Super Admin authorized approved article only) */}
      {activeBreakingArticle ? (
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="inline-flex items-center shrink-0 px-2.5 py-1 rounded-[2px] bg-[#B91C1C] text-white text-[11px] font-bold uppercase tracking-wider">
            Breaking News
          </span>
          <span
            className="text-[#C7C0B0] dark:text-[#3D4B40] hidden sm:inline shrink-0 select-none"
            aria-hidden="true"
          >
            |
          </span>
          <Link
            to={targetHref}
            className="text-[13.5px] font-semibold text-[#18221B] dark:text-white hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline underline-offset-2 transition-colors truncate min-w-0"
          >
            {breakingNews.headline}
          </Link>
        </div>
      ) : (
        <div className="text-xs font-medium text-[#626B64] dark:text-[#98A69B]">
          Tamil Nadu Volunteers · Digital Edition
        </div>
      )}

      {/* Right: Subtle Asia/Kolkata date with calendar icon */}
      <time
        dateTime={now.toISOString()}
        title={`Current date in Asia/Kolkata (IST): ${fullDateText}`}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#626B64] dark:text-[#A4B0A6] whitespace-nowrap tabular-nums shrink-0 self-start sm:self-auto"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="sm:hidden">{dateText}</span>
        <span className="hidden sm:inline">{fullDateText}</span>
      </time>
    </div>
  );
}
