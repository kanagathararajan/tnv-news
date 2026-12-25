import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, X } from 'lucide-react';
import { Article } from '../../types';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import { DistrictContributorSummary } from '../../utils/reportLogic';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/States';
import { UserAvatar } from './AdminWidgets';

interface DistrictContributorsSectionProps {
  contributors: DistrictContributorSummary[];
  scopeLabel: string;
  headingId?: string;
  showManageLink?: boolean;
  manageLinkTo?: string;
  /** Email addresses are visible only to authorized administrators. */
  showAuthorEmail?: boolean;
  /** Authorized preview handler for non-public (pending/rejected) submissions. */
  onPreviewArticle?: (article: Article) => void;
}

export function DistrictContributorsSection({
  contributors,
  scopeLabel,
  headingId = 'district-contributors-heading',
  showManageLink = false,
  manageLinkTo = '/admin?view=contributors',
  showAuthorEmail = false,
  onPreviewArticle,
}: DistrictContributorsSectionProps) {
  const [activeAuthorId, setActiveAuthorId] = useState<string | null>(null);
  const activeAuthor = activeAuthorId
    ? contributors.find((c) => c.userId === activeAuthorId) ?? null
    : null;

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveAuthorId(null);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  return (
    <section
      aria-labelledby={headingId}
      className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id={headingId}
          className="font-serif text-[21px] font-bold text-[#141A15] dark:text-white tracking-tight"
        >
          Author Contributions
        </h2>
        {showManageLink && (
          <Link
            to={manageLinkTo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] hover:bg-[#064B2F] hover:text-white dark:hover:bg-[#F5C400] dark:hover:text-[#003D26] transition-colors whitespace-nowrap"
          >
            View All Authors
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {contributors.length === 0 ? (
        <EmptyState
          title="No author submissions found"
          description="Only Authors with submitted articles for the selected district and date filters appear here."
        />
      ) : (
        <div className="w-full overflow-x-auto border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] bg-white dark:bg-[#161C18]">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <caption className="sr-only">
              Author contributions for {scopeLabel}
            </caption>
            <thead>
              <tr className="border-b border-[#DFD9CC] dark:border-[#29322C] bg-[#F5F2EB] dark:bg-[#141915]">
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB]">
                  Author
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB]">
                  Districts Covered
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] text-right whitespace-nowrap">
                  Total
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] text-right whitespace-nowrap">
                  Approved
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] text-right whitespace-nowrap">
                  Pending
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] text-right whitespace-nowrap">
                  Rejected
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] whitespace-nowrap">
                  Latest Submission
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] text-right whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4D7] dark:divide-[#263029] text-sm">
              {contributors.map((author) => (
                <tr key={author.userId} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E2520]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        src={author.avatarUrl}
                        initials={author.initials}
                        color={author.avatarColor}
                        className="h-9 w-9 text-xs border border-[#DFD9CC] dark:border-[#344036]"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#141A15] dark:text-white truncate">
                          {author.name}
                        </p>
                        {showAuthorEmail && (
                          <p className="text-[11px] font-mono text-[#626B64] dark:text-[#9CA89E] truncate">
                            {author.email}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#3C4B3E] dark:text-[#C5CFC7] max-w-[200px]">
                    <div className="flex flex-wrap gap-1">
                      {author.districtIds.map((dId) => (
                        <span
                          key={dId}
                          className="px-2 py-0.5 rounded-[3px] bg-[#F5F2EB] dark:bg-[#1E2620] border border-[#E2DDD0] dark:border-[#2C362E] text-[11px] whitespace-nowrap"
                        >
                          {getDistrictName(dId)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#141A15] dark:text-white tabular-nums">
                    {author.totalSubmissions}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#064B2F] dark:text-[#7CE0A0] tabular-nums">
                    {author.approvedCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#714D00] dark:text-[#F5C400] tabular-nums">
                    {author.pendingCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] tabular-nums">
                    {author.rejectedCount}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#626B64] dark:text-[#9CA89E] tabular-nums">
                    {author.latestSubmittedAt ? formatShortDate(author.latestSubmittedAt) : 'No submissions'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setActiveAuthorId(author.userId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EEF5F0] dark:hover:bg-[#193022] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Author
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Author Contribution History Modal */}
      {activeAuthor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="author-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
            <div className="px-5 py-4 border-b border-[#EAE4D7] dark:border-[#29322C] bg-[#FBF9F4] dark:bg-[#141915] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  src={activeAuthor.avatarUrl}
                  initials={activeAuthor.initials}
                  color={activeAuthor.avatarColor}
                  className="h-11 w-11 text-sm border border-[#F5C400]/60"
                />
                <div className="min-w-0">
                  <h3
                    id="author-modal-title"
                    className="font-serif text-xl font-bold text-[#141A15] dark:text-white truncate"
                  >
                    {activeAuthor.name}
                  </h3>
                  <p className="text-xs text-[#626B64] dark:text-[#9CA89E] truncate">
                    {showAuthorEmail ? `${activeAuthor.email} · ` : ''}
                    {activeAuthor.districtIds.map(getDistrictName).join(', ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveAuthorId(null)}
                aria-label="Close author contribution history"
                className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C]">
                  <p className="text-[11px] text-[#626B64] dark:text-[#9CA89E]">Total</p>
                  <p className="font-serif text-xl font-bold text-[#141A15] dark:text-white tabular-nums">
                    {activeAuthor.totalSubmissions}
                  </p>
                </div>
                <div className="p-3 rounded-[4px] bg-[#ECF5EF] dark:bg-[#142D1E] border border-[#BDDCC6] dark:border-[#245939]">
                  <p className="text-[11px] text-[#064B2F] dark:text-[#7CE0A0]">Approved</p>
                  <p className="font-serif text-xl font-bold text-[#064B2F] dark:text-[#7CE0A0] tabular-nums">
                    {activeAuthor.approvedCount}
                  </p>
                </div>
                <div className="p-3 rounded-[4px] bg-[#FEF9E6] dark:bg-[#2F250B] border border-[#F2DC86] dark:border-[#6A5212]">
                  <p className="text-[11px] text-[#714D00] dark:text-[#F5C400]">Pending</p>
                  <p className="font-serif text-xl font-bold text-[#714D00] dark:text-[#F5C400] tabular-nums">
                    {activeAuthor.pendingCount}
                  </p>
                </div>
                <div className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#311717] border border-[#F5C2C2] dark:border-[#6E2929]">
                  <p className="text-[11px] text-[#991B1B] dark:text-[#FCA5A5]">Rejected</p>
                  <p className="font-serif text-xl font-bold text-[#991B1B] dark:text-[#FCA5A5] tabular-nums">
                    {activeAuthor.rejectedCount}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#626B64] dark:text-[#9CA89E] mb-2">
                  Contribution History ({scopeLabel})
                </p>
                {activeAuthor.articles.length === 0 ? (
                  <p className="p-4 text-xs text-[#626B64] dark:text-[#9CA89E] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] bg-[#FAF8F3] dark:bg-[#1B221D]">
                    No articles submitted in the selected district scope yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EAE4D7] dark:divide-[#263029] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px]">
                    {activeAuthor.articles.map((art) => (
                      <div key={art.id} className="p-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          {art.status === 'approved' ? (
                            <Link
                              to={`/article/${art.id}`}
                              className="text-sm font-medium text-[#141A15] dark:text-white hover:text-[#064B2F] dark:hover:text-[#F5C400] line-clamp-2"
                            >
                              {art.title}
                            </Link>
                          ) : onPreviewArticle ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveAuthorId(null);
                                onPreviewArticle(art);
                              }}
                              className="text-left text-sm font-medium text-[#141A15] dark:text-white hover:text-[#064B2F] dark:hover:text-[#F5C400] line-clamp-2 cursor-pointer"
                            >
                              {art.title}
                            </button>
                          ) : (
                            <span className="text-sm font-medium text-[#141A15] dark:text-white line-clamp-2">
                              {art.title}
                            </span>
                          )}
                          <p className="mt-0.5 text-[11px] text-[#626B64] dark:text-[#9CA89E]">
                            {getDistrictName(art.districtId)} · {art.category} · Submitted {formatShortDate(art.submittedAt)}
                          </p>
                        </div>
                        <StatusBadge status={art.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveAuthorId(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
