import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FilePenLine,
  FilePlus2,
  FileText,
  Files,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ArticleStatus } from '../../types';
import { getDistrictName } from '../../mock/districts';
import {
  canUserEditArticle,
  canUserWriteArticles,
  formatShortDate,
  sortArticlesByLatest,
} from '../../utils/newsLogic';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  AdminStatCard,
  AdminTable,
  DashboardWelcomeHeader,
} from '../../components/admin/AdminWidgets';
import { EmptyState } from '../../components/common/States';
import { SearchBar } from '../../components/common/SearchBar';
import { useState } from 'react';

type AuthorView = 'dashboard' | 'articles';

export function MySubmissionsPage() {
  const { currentUser, articles } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawView = searchParams.get('view');
  const activeView: AuthorView = rawView === 'articles' ? 'articles' : 'dashboard';

  const statusParam = searchParams.get('status') as ArticleStatus | 'all' | null;
  const activeStatus: ArticleStatus | 'all' =
    statusParam && ['draft', 'pending', 'approved', 'rejected', 'removed', 'all'].includes(statusParam)
      ? statusParam
      : 'all';

  const myArticles = useMemo(() => {
    if (!currentUser) return [];
    // Strictly show ONLY the logged-in Author's own articles and private drafts
    return sortArticlesByLatest(
      articles.filter((a) => a.authorId === currentUser.id),
    );
  }, [articles, currentUser]);

  const [searchQuery, setSearchQuery] = useState('');

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myArticles.filter((a) => {
      if (activeStatus !== 'all' && a.status !== activeStatus) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        getDistrictName(a.districtId).toLowerCase().includes(q)
      );
    });
  }, [myArticles, activeStatus, searchQuery]);

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view your Author Dashboard"
        description="Track your drafts, pending reviews, published stories, and moderation feedback here."
        action={
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] text-white"
          >
            Login
          </Link>
        }
      />
    );
  }

  if (!canUserWriteArticles(currentUser)) {
    return (
      <EmptyState
        title="Author permission required"
        description="Only users with the Author role can write, edit, or submit articles."
        action={
          <Link
            to="/"
            className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] text-white"
          >
            Back to Home
          </Link>
        }
      />
    );
  }

  const publishedCount = myArticles.filter((a) => a.status === 'approved').length;
  const pendingCount = myArticles.filter((a) => a.status === 'pending').length;
  const rejectedCount = myArticles.filter((a) => a.status === 'rejected').length;
  const draftCount = myArticles.filter((a) => a.status === 'draft').length;
  const removedCount = myArticles.filter((a) => a.status === 'removed').length;

  const navigateToArticles = (status: ArticleStatus | 'all') => {
    const next = new URLSearchParams();
    next.set('view', 'articles');
    if (status !== 'all') next.set('status', status);
    setSearchParams(next);
  };

  const filterTabs: { id: ArticleStatus | 'all'; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: myArticles.length },
    { id: 'approved', label: 'Published', count: publishedCount },
    { id: 'pending', label: 'Pending Review', count: pendingCount },
    { id: 'rejected', label: 'Rejected', count: rejectedCount },
    { id: 'draft', label: 'Drafts', count: draftCount },
    ...(removedCount > 0
      ? [{ id: 'removed' as const, label: 'Removed', count: removedCount }]
      : []),
  ];

  const sectionHeading =
    activeView === 'dashboard'
      ? 'Recent Articles & Submissions'
      : activeStatus === 'draft'
        ? 'Saved Drafts'
        : activeStatus === 'approved'
          ? 'Published Articles'
          : activeStatus === 'pending'
            ? 'Pending Review Submissions'
            : activeStatus === 'rejected'
              ? 'Rejected Submissions & Feedback'
              : activeStatus === 'removed'
                ? 'Removed Articles'
                : 'My Articles';

  return (
    <div className="space-y-6">
      {/* Unified Personalized Welcome Header on Dashboard; focused heading on destination pages */}
      <DashboardWelcomeHeader
        user={currentUser}
        heading={activeView === 'dashboard' ? undefined : sectionHeading}
        subtitle={
          activeView === 'dashboard'
            ? "Here's an overview of your articles and contributions."
            : `Welcome Back, ${currentUser.name}!`
        }
        actions={
          <Link
            to="/author/submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Write Article
          </Link>
        }
      />

      {/* 5 Interactive Author Navigation Cards — Dashboard ONLY */}
      {activeView === 'dashboard' && (
        <section
          aria-label="Author article navigation"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5"
        >
          <AdminStatCard
            label="Total Articles"
            value={myArticles.length}
            emphasis="darkGreen"
            icon={<FileText className="h-4 w-4" />}
            helper="View all my articles"
            onClick={() => navigateToArticles('all')}
          />
          <AdminStatCard
            label="Published Articles"
            value={publishedCount}
            emphasis="green"
            icon={<CheckCircle2 className="h-4 w-4" />}
            helper="Live on TNV News"
            onClick={() => navigateToArticles('approved')}
          />
          <AdminStatCard
            label="Pending Review"
            value={pendingCount}
            emphasis="yellow"
            icon={<Clock className="h-4 w-4" />}
            helper="Awaiting moderation"
            onClick={() => navigateToArticles('pending')}
          />
          <AdminStatCard
            label="Rejected Articles"
            value={rejectedCount}
            emphasis="red"
            icon={<XCircle className="h-4 w-4" />}
            helper="Review feedback & edit"
            onClick={() => navigateToArticles('rejected')}
          />
          <AdminStatCard
            label="Drafts"
            value={draftCount}
            emphasis="neutral"
            icon={<Files className="h-4 w-4" />}
            helper="Saved unpublished drafts"
            onClick={() => navigateToArticles('draft')}
          />
        </section>
      )}

      {/* Articles & Feedback Section */}
      <section
        aria-labelledby="author-articles-heading"
        className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <h2
            id="author-articles-heading"
            className="font-serif text-[21px] font-bold text-[#141A15] dark:text-white tracking-tight"
          >
            {sectionHeading}
          </h2>

          <div
            className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 text-xs shrink-0"
            role="tablist"
            aria-label="Filter my articles by status"
          >
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeStatus === tab.id}
                onClick={() => navigateToArticles(tab.id)}
                className={`px-2.5 py-1.5 rounded-[4px] font-semibold border cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                  activeStatus === tab.id
                    ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                    : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#B9C4BB] hover:border-[#064B2F]/50'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {activeView === 'articles' && (
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search your articles by headline, category, or district…"
            className="max-w-md"
          />
        )}

        {filteredArticles.length === 0 ? (
          <EmptyState
            title={
              activeStatus === 'draft'
                ? 'No saved drafts yet'
                : activeStatus === 'all'
                  ? 'No articles created yet'
                  : `No ${activeStatus} articles`
            }
            description={
              activeStatus === 'draft'
                ? 'Use Write Article and click Save as Draft to store work-in-progress reports privately.'
                : 'Start writing a Tamil Nadu report to submit it for district editorial review.'
            }
            action={
              <Link
                to="/author/submit"
                className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
              >
                Write Article
              </Link>
            }
          />
        ) : (
          <AdminTable
            caption="Your articles, drafts, and moderation feedback"
            headers={['Headline', 'District', 'Updated', 'Status', 'Moderation Notes', 'Action']}
          >
            {filteredArticles.map((art) => (
              <tr key={art.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#202621]">
                <td className="px-4 py-3 font-medium text-[#141A15] dark:text-white max-w-sm">
                  {art.status === 'approved' ? (
                    <Link
                      to={`/article/${art.id}`}
                      className="hover:text-[#064B2F] dark:hover:text-[#F5C400] line-clamp-2"
                    >
                      {art.title}
                    </Link>
                  ) : (
                    <span className="line-clamp-2">{art.title}</span>
                  )}
                  <span className="block text-[11px] text-[#626B64] dark:text-[#9CA89E] mt-0.5">
                    {art.category}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-[#4A574C] dark:text-[#BFC9C1]">
                  {getDistrictName(art.districtId)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#5B6B5E] dark:text-[#9CA89E] tabular-nums">
                  {formatShortDate(art.submittedAt)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StatusBadge status={art.status} />
                </td>
                <td className="px-4 py-3 text-xs text-[#5B6B5E] dark:text-[#A4B0A6] max-w-xs leading-relaxed">
                  {art.status === 'removed'
                    ? `Removed by admin. Reason: ${art.deletionReason ?? 'Editorial policy action.'}`
                    : art.status === 'rejected'
                      ? art.rejectionReason ?? 'Returned for revision by editorial desk.'
                      : art.status === 'draft'
                        ? 'Private draft — not yet submitted for review.'
                        : art.status === 'approved'
                          ? 'Published live.'
                          : 'Awaiting district editorial review.'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {art.status === 'removed' ? (
                    <span className="text-xs text-[#8E9B90]">Unavailable</span>
                  ) : canUserEditArticle(currentUser, art) ? (
                    <Link
                      to={`/author/submit?edit=${art.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EAF1EC] dark:hover:bg-[#193022] focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                    >
                      <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                      {art.status === 'draft' ? 'Continue Editing' : 'Edit'}
                    </Link>
                  ) : (
                    <Link
                      to={`/article/${art.id}`}
                      className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                    >
                      View
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </AdminTable>
        )}
      </section>
    </div>
  );
}
