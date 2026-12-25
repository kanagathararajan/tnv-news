import { Link } from 'react-router-dom';
import { Radio, ArrowRight, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { formatRelativeTime, getAuthorizedBreakingNewsArticle } from '../../utils/newsLogic';
import { EditorialImage } from '../../components/common/EditorialImage';
import { EmptyState } from '../../components/common/States';

export function LiveNewsPage() {
  const { breakingNews, articles, currentUser } = useApp();

  const featuredLive = getAuthorizedBreakingNewsArticle(breakingNews, articles);

  if (!breakingNews.isActive || !featuredLive) {
    return (
      <div className="py-6">
        <EmptyState
          title="No active breaking news"
          description="Breaking news alerts are currently inactive. Only a Super Admin can authorize and activate a breaking-news bulletin."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white hover:bg-[#042915]"
              >
                Return to Home
              </Link>
              {currentUser?.role === 'super_admin' && (
                <Link
                  to="/superadmin?tab=breaking"
                  className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#FACC15] text-[#111812] hover:bg-[#EAB308]"
                >
                  Open Breaking News Controls
                </Link>
              )}
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-[#112418] text-white rounded-sm p-6 sm:p-8 border border-[#FACC15]/40">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#DC2626] text-white text-xs font-bold tracking-wider">
            <span className="h-2 w-2 rounded-full bg-white animate-live-pulse" aria-hidden="true" />
            BREAKING NEWS
          </span>
          <span className="text-xs text-[#FACC15] font-medium">
            Authorized by {breakingNews.updatedByName} · Updated {formatRelativeTime(breakingNews.updatedAt)}
          </span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight headline-balance">
          {breakingNews.headline}
        </h1>
        {featuredLive && (
          <div className="mt-5">
            <Link
              to={`/article/${featuredLive.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-sm bg-[#FACC15] text-[#111812] hover:bg-[#EAB308]"
            >
              Read full dispatch <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {featuredLive && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[16/10] overflow-hidden rounded-sm border border-[#DCE2D9] dark:border-[#2B332C]">
              <EditorialImage
                src={featuredLive.coverImage}
                alt={featuredLive.title}
                className="w-full h-full"
              />
            </div>

            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white flex items-center gap-2">
                <Radio className="h-5 w-5 text-[#DC2626]" />
                Latest Timeline Updates
              </h2>
              <div className="space-y-4">
                {(featuredLive.liveUpdates && featuredLive.liveUpdates.length > 0
                  ? featuredLive.liveUpdates
                  : [
                      {
                        id: 'fallback-lu',
                        timestamp: breakingNews.updatedAt,
                        heading: 'Breaking alert active',
                        detail: featuredLive.summary,
                      },
                    ]
                ).map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-4"
                  >
                    <p className="text-xs font-mono font-semibold text-[#DC2626] dark:text-[#FCA5A5] tabular-nums">
                      {formatRelativeTime(entry.timestamp)}
                    </p>
                    <h3 className="mt-1 font-serif text-lg font-bold text-[#141A15] dark:text-white">
                      {entry.heading}
                    </h3>
                    <p className="mt-1 text-sm text-[#4A574C] dark:text-[#BFC9C1] leading-relaxed">
                      {entry.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
              Dispatch Summary
            </h2>
            <p className="text-sm text-[#4A574C] dark:text-[#C5CFC7] leading-relaxed">
              {featuredLive.summary}
            </p>
            <div className="pt-3 border-t border-[#E4EAE2] dark:border-[#2B332C] text-xs space-y-1.5 text-[#556357] dark:text-[#9FAEA1]">
              <p><strong className="text-[#141A15] dark:text-white">District:</strong> {getDistrictName(featuredLive.districtId)}</p>
              <p><strong className="text-[#141A15] dark:text-white">Correspondent:</strong> {featuredLive.authorName}</p>
              <p><strong className="text-[#141A15] dark:text-white">Category:</strong> {featuredLive.category}</p>
            </div>
            <div className="p-3 rounded-sm bg-[#FEF6D8] dark:bg-[#31260A] border border-[#F4DF8A] dark:border-[#6A5212] flex items-start gap-2.5 text-xs text-[#6B4A00] dark:text-[#FACC15]">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Simulated breaking-news alert for frontend demonstration only.</span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
