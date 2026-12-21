import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Eye, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleStatus } from '../../types';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import { AdminStatCard, AdminTable } from '../../components/admin/AdminWidgets';
import { StatusBadge, RoleBadge } from '../../components/common/StatusBadge';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { EmptyState } from '../../components/common/States';
import { EditorialImage } from '../../components/common/EditorialImage';

export function DistrictAdminDashboard() {
  const { currentUser, articles, approveArticle, rejectArticle, users } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab: 'primary' | 'secondary' =
    searchParams.get('tab') === 'secondary' ? 'secondary' : 'primary';
  const statusFilterParam = searchParams.get('status') as ArticleStatus | 'all' | null;
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | 'all'>(
    statusFilterParam && ['pending', 'approved', 'rejected', 'all'].includes(statusFilterParam)
      ? statusFilterParam
      : 'pending',
  );

  useEffect(() => {
    if (statusFilterParam && ['pending', 'approved', 'rejected', 'all'].includes(statusFilterParam)) {
      setStatusFilter(statusFilterParam);
    }
  }, [statusFilterParam]);

  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [modalState, setModalState] = useState<{
    type: 'approve' | 'reject';
    article: Article;
  } | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const primaryId = currentUser?.primaryDistrictId ?? null;
  const secondaryId = currentUser?.secondaryDistrictId ?? null;

  const primaryArticles = useMemo(
    () => (primaryId ? articles.filter((a) => a.districtId === primaryId) : []),
    [articles, primaryId],
  );

  const secondaryArticles = useMemo(
    () => (secondaryId ? articles.filter((a) => a.districtId === secondaryId) : []),
    [articles, secondaryId],
  );

  const currentScopeArticles = activeTab === 'primary' ? primaryArticles : secondaryArticles;

  const filteredArticles = useMemo(() => {
    if (statusFilter === 'all') return currentScopeArticles;
    return currentScopeArticles.filter((a) => a.status === statusFilter);
  }, [currentScopeArticles, statusFilter]);

  const secondaryPrimaryOwner = useMemo(() => {
    if (!secondaryId) return null;
    return users.find(
      (u) => u.role === 'district_admin' && u.primaryDistrictId === secondaryId,
    );
  }, [users, secondaryId]);

  if (!currentUser || (currentUser.role !== 'district_admin' && currentUser.role !== 'super_admin')) {
    return (
      <EmptyState
        title="District Admin access required"
        description="Sign in using District Admin A (admin.chennai@tnvnews.demo) or District Admin B (admin.coimbatore@tnvnews.demo) to inspect primary vs. secondary district moderation rules."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white">
            Sign in as District Admin
          </Link>
        }
      />
    );
  }

  const handleConfirm = () => {
    if (!modalState) return;
    if (modalState.type === 'approve') {
      approveArticle(modalState.article.id);
    } else {
      rejectArticle(modalState.article.id, rejectionReason);
    }
    setModalState(null);
    setRejectionReason('');
  };

  const pendingCount = primaryArticles.filter((a) => a.status === 'pending').length;
  const approvedCount = primaryArticles.filter((a) => a.status === 'approved').length;
  const rejectedCount = primaryArticles.filter((a) => a.status === 'rejected').length;

  return (
    <div className="space-y-8">
      {/* Admin Profile Header */}
      <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="h-14 w-14 rounded-sm flex items-center justify-center text-lg font-bold text-white shrink-0 border border-[#FACC15]/50"
            style={{ backgroundColor: currentUser.avatarColor }}
          >
            {currentUser.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#104D2B] dark:text-white">
                District Admin Dashboard
              </h1>
              <RoleBadge role={currentUser.role} />
            </div>
            <p className="text-sm text-[#556357] dark:text-[#A4B0A6] mt-0.5">
              {currentUser.name} · {currentUser.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs border-t lg:border-t-0 lg:border-l border-[#E4EAE2] dark:border-[#2C352E] pt-3 lg:pt-0 lg:pl-5">
          <div>
            <span className="text-[#5B6B5E] dark:text-[#9CA89E] block">Primary District</span>
            <span className="font-semibold text-[#176B3A] dark:text-[#FACC15] text-sm">
              {primaryId ? getDistrictName(primaryId) : 'Unassigned'}
            </span>
          </div>
          <div>
            <span className="text-[#5B6B5E] dark:text-[#9CA89E] block">Secondary District</span>
            <span className="font-semibold text-[#141A15] dark:text-white text-sm">
              {secondaryId ? getDistrictName(secondaryId) : 'None'}
            </span>
          </div>
        </div>
      </div>

      {/* Primary District Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard label="Total Primary Articles" value={primaryArticles.length} helper={primaryId ? getDistrictName(primaryId) : undefined} />
        <AdminStatCard label="Pending Review" value={pendingCount} emphasis="yellow" helper="Awaiting moderation" />
        <AdminStatCard label="Approved" value={approvedCount} emphasis="green" helper="Published" />
        <AdminStatCard label="Rejected" value={rejectedCount} helper="Declined drafts" />
      </div>

      {/* District Assignment Switch Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE2D9] dark:border-[#2B332C] pb-3">
        <div className="flex items-center gap-1 bg-[#EBF0E9] dark:bg-[#1E241F] p-1 rounded-sm" role="tablist" aria-label="Assigned districts">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'primary'}
            onClick={() => setSearchParams({ tab: 'primary' })}
            className={`px-4 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'primary'
                ? 'bg-white dark:bg-[#104D2B] text-[#104D2B] dark:text-[#FACC15] shadow-xs'
                : 'text-[#4F5D51] dark:text-[#A9B5AB]'
            }`}
          >
            Primary: {primaryId ? getDistrictName(primaryId) : 'None'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'secondary'}
            onClick={() => setSearchParams({ tab: 'secondary' })}
            className={`px-4 py-2 text-xs font-semibold rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'secondary'
                ? 'bg-white dark:bg-[#104D2B] text-[#104D2B] dark:text-[#FACC15] shadow-xs'
                : 'text-[#4F5D51] dark:text-[#A9B5AB]'
            }`}
          >
            Secondary: {secondaryId ? getDistrictName(secondaryId) : 'None'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1.5 rounded-sm font-semibold capitalize cursor-pointer border transition-colors ${
                statusFilter === status
                  ? 'bg-[#176B3A] text-white border-[#176B3A]'
                  : 'bg-white dark:bg-[#1A1E1B] border-[#CFD8CE] dark:border-[#344036] text-[#4F5D51] dark:text-[#B9C4BB]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Supervision-only notice for Secondary District */}
      {activeTab === 'secondary' && (
        <div
          className="p-4 rounded-sm bg-[#FEF6D8] dark:bg-[#31260A] border border-[#F4DF8A] dark:border-[#6A5212] flex items-start gap-3 text-sm text-[#6B4A00] dark:text-[#FACC15]"
          role="note"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Supervision-Only Access</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              You have supervision-only access to{' '}
              <strong>{secondaryId ? getDistrictName(secondaryId) : 'this district'}</strong>.
              Approve and Reject controls are intentionally disabled. Only the designated primary District Admin
              {secondaryPrimaryOwner ? ` (${secondaryPrimaryOwner.name})` : ''} or a Super Admin can approve articles here.
            </p>
          </div>
        </div>
      )}

      {/* Articles Table */}
      {filteredArticles.length === 0 ? (
        <EmptyState
          title={`No ${statusFilter === 'all' ? '' : statusFilter} articles in ${
            activeTab === 'primary'
              ? primaryId ? getDistrictName(primaryId) : 'primary district'
              : secondaryId ? getDistrictName(secondaryId) : 'secondary district'
          }`}
          description="Try switching status filter tabs or check the other assigned district."
        />
      ) : (
        <AdminTable
          headers={
            activeTab === 'primary'
              ? ['Headline', 'Author', 'Submitted', 'Status', 'Actions']
              : ['Headline', 'Author', 'Submitted', 'Status', 'Preview']
          }
        >
          {filteredArticles.map((art) => (
            <tr key={art.id} className="hover:bg-[#F7F9F5] dark:hover:bg-[#202621]">
              <td className="px-4 py-3 font-medium text-[#141A15] dark:text-white max-w-xs">
                <p className="line-clamp-2">{art.title}</p>
                <span className="text-[11px] text-[#647366] dark:text-[#929F94]">
                  {art.category}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-[#4A574C] dark:text-[#BFC9C1]">
                {art.authorName}
              </td>
              <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#5B6B5E] dark:text-[#9CA89E] tabular-nums">
                {formatShortDate(art.submittedAt)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <StatusBadge status={art.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewArticle(art)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-sm border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#EFF4ED] dark:hover:bg-[#252D26] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>

                  {activeTab === 'primary' && art.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setModalState({ type: 'approve', article: art })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalState({ type: 'reject', article: art })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-sm bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      {/* Article preview drawer/modal */}
      {previewArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Article preview"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-[#1A1E1B] border border-[#CFD8CE] dark:border-[#344036] rounded-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
                    {getDistrictName(previewArticle.districtId)} · {previewArticle.category}
                  </span>
                  <StatusBadge status={previewArticle.status} />
                </div>
                <h2 className="font-serif text-2xl font-bold text-[#141A15] dark:text-white">
                  {previewArticle.title}
                </h2>
                <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                  By {previewArticle.authorName} · Submitted {formatShortDate(previewArticle.submittedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Close preview"
                className="p-1 text-[#5A675C] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-[16/9] rounded-sm overflow-hidden border border-[#DCE2D9] dark:border-[#2B332C]">
              <EditorialImage src={previewArticle.coverImage} alt={previewArticle.title} className="w-full h-full" />
            </div>
            <div className="space-y-3 text-sm text-[#2C3A2F] dark:text-[#D5DDD6] leading-relaxed">
              {previewArticle.content.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E4EAE2] dark:border-[#2B332C] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                className="px-4 py-2 text-sm font-medium rounded-sm border border-[#CFD8CE] dark:border-[#39423A] cursor-pointer"
              >
                Close
              </button>
              {activeTab === 'primary' && previewArticle.status === 'pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const art = previewArticle;
                      setPreviewArticle(null);
                      setModalState({ type: 'reject', article: art });
                    }}
                    className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#B91C1C] text-white cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const art = previewArticle;
                      setPreviewArticle(null);
                      setModalState({ type: 'approve', article: art });
                    }}
                    className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                  >
                    Approve
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmationModal
        isOpen={Boolean(modalState)}
        title={
          modalState?.type === 'approve'
            ? 'Approve & publish article?'
            : 'Reject submitted article?'
        }
        description={
          modalState?.type === 'approve'
            ? `“${modalState?.article.title}” will be published immediately in ${
                modalState ? getDistrictName(modalState.article.districtId) : ''
              } and notify subscribed readers.`
            : `“${modalState?.article.title}” will be marked Rejected and returned to the author’s submission list.`
        }
        confirmLabel={modalState?.type === 'approve' ? 'Approve & Publish' : 'Confirm Reject'}
        variant={modalState?.type === 'approve' ? 'approve' : 'reject'}
        onConfirm={handleConfirm}
        onCancel={() => {
          setModalState(null);
          setRejectionReason('');
        }}
      >
        {modalState?.type === 'reject' && (
          <div className="space-y-1.5">
            <label htmlFor="reject-reason" className="block text-xs font-semibold">
              Reason for rejection (optional)
            </label>
            <textarea
              id="reject-reason"
              rows={2}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain what needs correction or source verification…"
              className="w-full p-2.5 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
            />
          </div>
        )}
      </ConfirmationModal>
    </div>
  );
}
