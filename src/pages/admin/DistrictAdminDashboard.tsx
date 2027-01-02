import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  MapPin,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleStatus, ReportStatus } from '../../types';
import { DISTRICTS, getDistrictName } from '../../mock/districts';
import {
  MONTH_OPTIONS,
  canUserModerateArticle,
  formatShortDate,
  getAvailableYears,
  sortArticlesByLatest,
} from '../../utils/newsLogic';
import {
  getAssignedDistrictIds,
  getDistrictContributors,
} from '../../utils/reportLogic';
import { AdminStatCard, AdminTable, DashboardWelcomeHeader } from '../../components/admin/AdminWidgets';
import { ReaderReportsSection } from '../../components/admin/ReaderReportsSection';
import { DistrictContributorsSection } from '../../components/admin/DistrictContributorsSection';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { EmptyState } from '../../components/common/States';
import { EditorialImage } from '../../components/common/EditorialImage';

type AdminView =
  | 'dashboard'
  | 'my-articles'
  | 'reviews'
  | 'reports'
  | 'contributors';

export function DistrictAdminDashboard() {
  const {
    currentUser,
    articles,
    reports,
    users,
    approveArticle,
    rejectArticle,
    removeArticle,
    markReportUnderReview,
    resolveReport,
    escalateReportToSuperAdmin,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawView = searchParams.get('view') as AdminView | null;
  const activeView: AdminView =
    rawView &&
    ['dashboard', 'my-articles', 'reviews', 'reports', 'contributors'].includes(rawView)
      ? rawView
      : 'dashboard';

  const statusFilterParam = searchParams.get('status') as ArticleStatus | 'all' | null;
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | 'all'>(
    statusFilterParam && ['pending', 'approved', 'rejected', 'all'].includes(statusFilterParam)
      ? statusFilterParam
      : 'all',
  );

  const validReportStatuses: readonly ReportStatus[] = [
    'new',
    'under_review',
    'escalated',
    'resolved',
  ];
  const rawReportStatus = searchParams.get('status');
  const reportStatusFilter: 'all' | ReportStatus =
    activeView === 'reports' &&
    rawReportStatus &&
    (validReportStatuses as readonly string[]).includes(rawReportStatus)
      ? (rawReportStatus as ReportStatus)
      : 'all';

  useEffect(() => {
    if (
      activeView !== 'reports' &&
      statusFilterParam &&
      ['pending', 'approved', 'rejected', 'all'].includes(statusFilterParam)
    ) {
      setStatusFilter(statusFilterParam);
    } else if (!statusFilterParam) {
      setStatusFilter('all');
    }
  }, [statusFilterParam, activeView]);

  const selectedDistrictParam = searchParams.get('district') ?? 'all';
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [modalState, setModalState] = useState<{
    type: 'approve' | 'reject';
    article: Article;
  } | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewArticle(null);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  const isSuperAdmin = currentUser?.role === 'super_admin';

  // Assigned districts: for District Admin strictly their assignedDistrictIds; for Super Admin all operational/active districts
  const assignedDistrictIds = useMemo(() => {
    if (isSuperAdmin) {
      return DISTRICTS.filter((d) => !d.isGeneral).map((d) => d.id);
    }
    return getAssignedDistrictIds(currentUser);
  }, [currentUser, isSuperAdmin]);

  // Guard against unassigned district URL tampering
  const selectedDistrict =
    selectedDistrictParam !== 'all' && assignedDistrictIds.includes(selectedDistrictParam)
      ? selectedDistrictParam
      : 'all';

  const activeDistrictIds = useMemo(
    () => (selectedDistrict === 'all' ? assignedDistrictIds : [selectedDistrict]),
    [selectedDistrict, assignedDistrictIds],
  );
  const activeDistrictSet = useMemo(
    () => new Set(activeDistrictIds),
    [activeDistrictIds],
  );

  const availableYears = useMemo(
    () => getAvailableYears(articles),
    [articles],
  );

  const scopedDistrictArticles = useMemo(() => {
    if (activeDistrictIds.length === 0) return [];
    // Never expose private author drafts to District Admins
    const base = articles.filter(
      (a) => a.status !== 'draft' && activeDistrictSet.has(a.districtId),
    );
    const dateFiltered = base.filter((a) => {
      if (selectedMonth === 'all' && selectedYear === 'all') return true;
      const d = new Date(a.submittedAt || a.publishedAt);
      if (Number.isNaN(d.getTime())) return false;
      if (selectedYear !== 'all' && d.getUTCFullYear().toString() !== selectedYear) {
        return false;
      }
      if (selectedMonth !== 'all' && d.getUTCMonth().toString() !== selectedMonth) {
        return false;
      }
      return true;
    });
    return sortArticlesByLatest(dateFiltered);
  }, [articles, activeDistrictIds.length, activeDistrictSet, selectedMonth, selectedYear]);

  const approvedDistrictArticles = useMemo(
    () => scopedDistrictArticles.filter((a) => a.status === 'approved'),
    [scopedDistrictArticles],
  );

  const filteredArticles = useMemo(() => {
    if (statusFilter === 'all') return scopedDistrictArticles;
    return scopedDistrictArticles.filter((a) => a.status === statusFilter);
  }, [scopedDistrictArticles, statusFilter]);

  const scopedReports = useMemo(() => {
    if (activeDistrictIds.length === 0) return [];
    return reports.filter((r) => {
      if (!activeDistrictSet.has(r.districtId)) return false;
      if (selectedMonth === 'all' && selectedYear === 'all') return true;
      const d = new Date(r.submittedAt);
      if (Number.isNaN(d.getTime())) return false;
      if (selectedYear !== 'all' && d.getUTCFullYear().toString() !== selectedYear) {
        return false;
      }
      if (selectedMonth !== 'all' && d.getUTCMonth().toString() !== selectedMonth) {
        return false;
      }
      return true;
    });
  }, [reports, activeDistrictIds.length, activeDistrictSet, selectedMonth, selectedYear]);

  // Authors ONLY — derived dynamically from submitted articles matching active district & date filters
  const districtContributors = useMemo(
    () => getDistrictContributors(scopedDistrictArticles, users, activeDistrictIds),
    [scopedDistrictArticles, users, activeDistrictIds],
  );

  if (
    !currentUser ||
    (currentUser.role !== 'district_admin' && currentUser.role !== 'super_admin')
  ) {
    return (
      <EmptyState
        title="District Admin access required"
        description="Sign in using a District Admin account to manage assigned districts, reviews, reader reports, and authors."
        action={
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
          >
            Sign in as District Admin
          </Link>
        }
      />
    );
  }

  const updateDistrictSelection = (districtId: string) => {
    const next = new URLSearchParams(searchParams);
    if (districtId === 'all') {
      next.delete('district');
    } else {
      next.set('district', districtId);
    }
    setSearchParams(next);
  };

  const navigateToView = (view: AdminView, status: ArticleStatus | 'all' = 'all') => {
    setStatusFilter(status);
    const next = new URLSearchParams(searchParams);
    next.set('view', view);
    if (status === 'all') {
      next.delete('status');
    } else {
      next.set('status', status);
    }
    setSearchParams(next);
  };

  const navigateToReports = (status: 'all' | ReportStatus = 'all') => {
    const next = new URLSearchParams(searchParams);
    next.set('view', 'reports');
    if (status === 'all') {
      next.delete('status');
    } else {
      next.set('status', status);
    }
    setSearchParams(next);
  };

  const handleConfirmModeration = () => {
    if (!modalState) return;
    if (modalState.type === 'approve') {
      approveArticle(modalState.article.id);
    } else {
      rejectArticle(modalState.article.id, rejectionReason);
    }
    setModalState(null);
    setRejectionReason('');
  };

  const pendingCount = scopedDistrictArticles.filter((a) => a.status === 'pending').length;
  const approvedCount = scopedDistrictArticles.filter((a) => a.status === 'approved').length;
  const rejectedCount = scopedDistrictArticles.filter((a) => a.status === 'rejected').length;

  const scopeLabel =
    selectedDistrict === 'all'
      ? isSuperAdmin
        ? 'All Operational Districts'
        : `All Assigned Districts (${assignedDistrictIds.length})`
      : getDistrictName(selectedDistrict);

  const viewTitleMap: Record<Exclude<AdminView, 'dashboard'>, string> = {
    'my-articles': 'Approved Articles',
    reviews: 'Review & Approvals',
    reports: 'Reader Reports',
    contributors: 'Author Contributions',
  };

  const welcomeHeading =
    activeView === 'dashboard'
      ? `Welcome Back, ${currentUser.name}!`
      : viewTitleMap[activeView];

  const welcomeSubtitle =
    activeView === 'dashboard'
      ? undefined
      : `Welcome Back, ${currentUser.name}!`;

  return (
    <div className="space-y-6">
      {/* 1. Personalized Welcome Header & Filter Controls */}
      <DashboardWelcomeHeader
        user={currentUser}
        heading={welcomeHeading}
        subtitle={welcomeSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#064B2F] dark:text-[#F5C400] shrink-0" aria-hidden="true" />
              <label htmlFor="assigned-district-selector" className="sr-only">
                Select Assigned District
              </label>
              <select
                id="assigned-district-selector"
                value={selectedDistrict}
                onChange={(e) => updateDistrictSelection(e.target.value)}
                className="h-9 px-3 text-xs sm:text-[13px] font-semibold rounded-[4px] bg-white dark:bg-[#1A211C] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
              >
                <option value="all">
                  {isSuperAdmin
                    ? 'All Assigned Districts (All 35)'
                    : `All Assigned Districts (${assignedDistrictIds.length})`}
                </option>
                {assignedDistrictIds.map((dId) => (
                  <option key={dId} value={dId}>
                    {getDistrictName(dId)}
                  </option>
                ))}
              </select>
            </div>

            {activeView !== 'contributors' && (
              <div className="flex items-center gap-1.5">
                <label htmlFor="admin-month-filter" className="sr-only">Filter by month</label>
                <select
                  id="admin-month-filter"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="h-9 px-2.5 text-xs font-medium rounded-[4px] bg-white dark:bg-[#1A211C] border border-[#DFD9CC] dark:border-[#2E3831] text-[#243027] dark:text-[#DCE4DD] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <label htmlFor="admin-year-filter" className="sr-only">Filter by year</label>
                <select
                  id="admin-year-filter"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="h-9 px-2.5 text-xs font-medium rounded-[4px] bg-white dark:bg-[#1A211C] border border-[#DFD9CC] dark:border-[#2E3831] text-[#243027] dark:text-[#DCE4DD] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                >
                  <option value="all">All Years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        }
      />

      {assignedDistrictIds.length === 0 && !isSuperAdmin && (
        <EmptyState
          title="No assigned districts yet"
          description="Your account currently has no assigned districts. Ask a Super Admin to assign one or more districts to your account."
        />
      )}

      {/* VIEW: APPROVED ARTICLES (Approved articles only in assigned districts) */}
      {activeView === 'my-articles' && assignedDistrictIds.length > 0 && (
        <section
          aria-labelledby="district-my-articles-heading"
          className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="district-my-articles-heading"
                className="font-serif text-[21px] font-bold text-[#141A15] dark:text-white tracking-tight"
              >
                Approved Articles
              </h2>
              <p className="text-xs text-[#566159] dark:text-[#9CA89E] mt-0.5">
                {scopeLabel} · {approvedDistrictArticles.length} approved{' '}
                {approvedDistrictArticles.length === 1 ? 'article' : 'articles'}
              </p>
            </div>
          </div>

          {approvedDistrictArticles.length === 0 ? (
            <EmptyState
              title={`No approved articles in ${scopeLabel}`}
              description="Approved articles written by Authors for your assigned districts will appear here."
            />
          ) : (
            <AdminTable
              caption={`Approved articles for ${scopeLabel}`}
              headers={['Headline', 'District', 'Author', 'Submitted', 'Status', 'Actions']}
            >
              {approvedDistrictArticles.map((art) => (
                <tr key={art.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E2520]">
                  <td className="px-4 py-3 font-medium text-[#141A15] dark:text-white max-w-sm">
                    <div className="flex items-start gap-2.5">
                      <div className="w-14 h-10 shrink-0 rounded-[3px] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#29322C]">
                        <EditorialImage
                          src={art.coverImage}
                          alt={art.title}
                          className="w-full h-full"
                          fallbackLabel={getDistrictName(art.districtId)}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 leading-snug">{art.title}</p>
                        <span className="text-[11px] text-[#626B64] dark:text-[#9CA89E]">
                          {art.category}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-[#064B2F] dark:text-[#F5C400]">
                    {getDistrictName(art.districtId)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[#3C4B3E] dark:text-[#C5CFC7]">
                    {art.authorName}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#626B64] dark:text-[#9CA89E] tabular-nums">
                    {formatShortDate(art.submittedAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={art.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setPreviewArticle(art)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Preview
                    </button>
                  </td>
                </tr>
              ))}
            </AdminTable>
          )}
        </section>
      )}

      {/* VIEW: DASHBOARD (Welcome -> Summary cards -> Reader Reports -> Recent Submissions -> Author Contributions) */}
      {activeView === 'dashboard' && assignedDistrictIds.length > 0 && (
        <>
          {/* 3. Summary navigation cards */}
          <section aria-label="District summary navigation" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Total Articles"
              value={scopedDistrictArticles.length}
              emphasis="darkGreen"
              icon={<FileText className="h-4 w-4" />}
              helper={`Open ${scopeLabel} articles`}
              onClick={() => navigateToView('reviews', 'all')}
            />
            <AdminStatCard
              label="Pending Review"
              value={pendingCount}
              emphasis="yellow"
              icon={<Clock className="h-4 w-4" />}
              helper="Awaiting moderation"
              onClick={() => navigateToView('reviews', 'pending')}
            />
            <AdminStatCard
              label="Approved"
              value={approvedCount}
              emphasis="green"
              icon={<CheckCircle2 className="h-4 w-4" />}
              helper="Approved live articles"
              onClick={() => navigateToView('my-articles', 'approved')}
            />
            <AdminStatCard
              label="Rejected"
              value={rejectedCount}
              emphasis="red"
              icon={<XCircle className="h-4 w-4" />}
              helper="Returned for revision"
              onClick={() => navigateToView('reviews', 'rejected')}
            />
          </section>

          {/* 4. Reader Reports */}
          <ReaderReportsSection
            reports={scopedReports}
            articles={articles}
            currentUser={currentUser}
            scopeLabel={scopeLabel}
            mode="overview"
            onNavigateToReports={navigateToReports}
            onReviewArticle={setPreviewArticle}
            onMarkUnderReview={markReportUnderReview}
            onResolveReport={resolveReport}
            onEscalateReport={escalateReportToSuperAdmin}
            onDeleteArticle={removeArticle}
          />
        </>
      )}

      {/* VIEW: DEDICATED READER REPORTS */}
      {activeView === 'reports' && assignedDistrictIds.length > 0 && (
        <ReaderReportsSection
          reports={scopedReports}
          articles={articles}
          currentUser={currentUser}
          scopeLabel={scopeLabel}
          mode="full"
          initialStatusFilter={reportStatusFilter}
          onStatusFilterChange={navigateToReports}
          availableDistrictIds={activeDistrictIds}
          onReviewArticle={setPreviewArticle}
          onMarkUnderReview={markReportUnderReview}
          onResolveReport={resolveReport}
          onEscalateReport={escalateReportToSuperAdmin}
          onDeleteArticle={removeArticle}
          headingId="dedicated-reader-reports-heading"
          compactHeader
        />
      )}

      {/* 5. Recent Submissions (Dashboard) & Full Review Queue (reviews view) */}
      {(activeView === 'dashboard' || activeView === 'reviews') && assignedDistrictIds.length > 0 && (
        <section
          aria-labelledby="recent-submissions-heading"
          className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="recent-submissions-heading"
                className="font-serif text-[21px] font-bold text-[#141A15] dark:text-white tracking-tight"
              >
                {activeView === 'reviews' ? 'Review & Approvals Queue' : 'Recent Submissions'}
              </h2>
              <p className="text-xs text-[#626B64] dark:text-[#9CA89E] mt-0.5">
                {scopeLabel} · {approvedCount} approved · {pendingCount} pending · {rejectedCount} rejected
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs" role="tablist" aria-label="Filter submissions by status">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  onClick={() =>
                    activeView === 'reviews'
                      ? navigateToView('reviews', status)
                      : setStatusFilter(status)
                  }
                  className={`px-2.5 py-1.5 rounded-[4px] font-semibold capitalize cursor-pointer border transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                    statusFilter === status
                      ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                      : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#B9C4BB]'
                  }`}
                >
                  {status === 'all' ? `All (${scopedDistrictArticles.length})` : status === 'pending' ? `Pending (${pendingCount})` : status === 'approved' ? `Approved (${approvedCount})` : `Rejected (${rejectedCount})`}
                </button>
              ))}
            </div>
          </div>

          {filteredArticles.length === 0 ? (
            <EmptyState
              title={
                statusFilter === 'pending'
                  ? 'No pending articles.'
                  : scopedDistrictArticles.length === 0
                    ? 'No articles available.'
                    : `No ${statusFilter === 'all' ? '' : statusFilter} articles in ${scopeLabel}`
              }
              description={
                scopedDistrictArticles.length === 0
                  ? 'Submitted articles assigned to your districts will appear here.'
                  : 'Try switching the status filter or selecting another assigned district.'
              }
            />
          ) : (
            <AdminTable
              caption={`${activeView === 'reviews' ? 'Review and approvals queue' : 'Recent submissions'} for ${scopeLabel}`}
              headers={['Headline', 'District', 'Author', 'Submitted', 'Status', 'Actions']}
            >
              {(activeView === 'dashboard' ? filteredArticles.slice(0, 8) : filteredArticles).map(
                (art) => {
                  const canModerate = canUserModerateArticle(currentUser, art);
                  return (
                    <tr key={art.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E2520]">
                      <td className="px-4 py-3 font-medium text-[#141A15] dark:text-white max-w-sm">
                        <div className="flex items-start gap-2.5">
                          <div className="w-14 h-10 shrink-0 rounded-[3px] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#29322C]">
                            <EditorialImage
                              src={art.coverImage}
                              alt={art.title}
                              className="w-full h-full"
                              fallbackLabel={getDistrictName(art.districtId)}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-2 leading-snug">{art.title}</p>
                            <span className="text-[11px] text-[#626B64] dark:text-[#9CA89E]">
                              {art.category}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-[#064B2F] dark:text-[#F5C400]">
                        {getDistrictName(art.districtId)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[#3C4B3E] dark:text-[#C5CFC7]">
                        {art.authorName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#626B64] dark:text-[#9CA89E] tabular-nums">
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
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Preview
                          </button>

                          {canModerate && art.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setModalState({ type: 'approve', article: art })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setModalState({ type: 'reject', article: art })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                },
              )}
            </AdminTable>
          )}
        </section>
      )}

      {/* 6. Author Contributions (Authors only, derived from actual submissions) */}
      {(activeView === 'dashboard' || activeView === 'contributors') && assignedDistrictIds.length > 0 && (
        <DistrictContributorsSection
          contributors={districtContributors}
          showManageLink={activeView === 'dashboard'}
          manageLinkTo={
            selectedDistrict !== 'all'
              ? `/admin?view=contributors&district=${selectedDistrict}`
              : '/admin?view=contributors'
          }
          showAuthorEmail
          scopeLabel={scopeLabel}
          onPreviewArticle={(art) => setPreviewArticle(art)}
        />
      )}

      {/* Article preview modal */}
      {previewArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Article preview"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] p-6 space-y-4 shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400]">
                    {getDistrictName(previewArticle.districtId)} · {previewArticle.category}
                  </span>
                  <StatusBadge status={previewArticle.status} />
                </div>
                <h2 className="font-serif text-2xl font-bold text-[#141A15] dark:text-white">
                  {previewArticle.title}
                </h2>
                <p className="text-xs text-[#626B64] dark:text-[#9CA89E]">
                  By {previewArticle.authorName} · Submitted {formatShortDate(previewArticle.submittedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="aspect-[16/9] rounded-[4px] overflow-hidden border border-[#DFD9CC] dark:border-[#29322C]">
              <EditorialImage
                src={previewArticle.coverImage}
                alt={previewArticle.title}
                className="w-full h-full"
              />
            </div>
            <div className="space-y-3 text-sm text-[#2C3A2F] dark:text-[#D5DDD6] leading-relaxed">
              {previewArticle.content.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="pt-3 border-t border-[#EAE4D7] dark:border-[#29322C] flex flex-wrap items-center justify-between gap-2">
              <Link
                to={`/article/${previewArticle.id}`}
                className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline"
              >
                Open Public Article Page →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewArticle(null)}
                  className="px-4 py-2 text-xs font-medium rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] cursor-pointer"
                >
                  Close
                </button>
                {canUserModerateArticle(currentUser, previewArticle) &&
                  previewArticle.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const art = previewArticle;
                          setPreviewArticle(null);
                          setModalState({ type: 'reject', article: art });
                        }}
                        className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#B91C1C] text-white cursor-pointer"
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
                        className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                      >
                        Approve
                      </button>
                    </>
                  )}
              </div>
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
        onConfirm={handleConfirmModeration}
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
              className="w-full p-2.5 text-sm rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036]"
            />
          </div>
        )}
      </ConfirmationModal>
    </div>
  );
}
