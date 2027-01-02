import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  Article,
  ArticleReport,
  ReportReason,
  ReportStatus,
  User,
} from '../../types';
import { getDistrictName } from '../../mock/districts';
import { canUserRemoveArticle, formatShortDate } from '../../utils/newsLogic';
import {
  REPORT_REASONS,
  ReportSortDirection,
  canAdminActOnReport,
  filterAndPaginateReports,
  formatRelativeTime,
  getDisplayReporterName,
  getLatestReports,
  getReportMetrics,
  maskReporterEmail,
} from '../../utils/reportLogic';
import { ReportReasonBadge, ReportStatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/States';
import { EditorialImage } from '../common/EditorialImage';

interface ReaderReportsSectionProps {
  reports: ArticleReport[];
  articles: Article[];
  currentUser: User;
  scopeLabel: string;
  onReviewArticle: (article: Article) => void;
  onMarkUnderReview: (reportId: string) => void;
  onResolveReport: (reportId: string, note: string) => void;
  onEscalateReport: (reportId: string, note: string) => void;
  onDeleteArticle?: (
    articleId: string,
    deletionReason: string,
  ) => { success: boolean; error?: string };
  headingId?: string;
  compactHeader?: boolean;
  /** 'overview' shows only the 3 newest reports; 'full' shows complete searchable/paginated history. */
  mode?: 'overview' | 'full';
  /** Navigates from overview cards / View All Reports button to the dedicated Reports view. */
  onNavigateToReports?: (status: 'all' | ReportStatus) => void;
  /** Initial / externally synced status filter when in 'full' mode. */
  initialStatusFilter?: 'all' | ReportStatus;
  /** Called when the status filter changes in 'full' mode so URL params can stay synced. */
  onStatusFilterChange?: (status: 'all' | ReportStatus) => void;
  /** District IDs offered in the District filter dropdown in 'full' mode. */
  availableDistrictIds?: string[];
  /** Number of rows per page in 'full' mode. */
  pageSize?: number;
}

interface SummaryCardDef {
  id: 'all' | ReportStatus;
  label: string;
  count: number;
  icon: React.ReactNode;
  accentCard: string;
  accentIcon: string;
  accentCount: string;
  accentBorderActive: string;
  ariaLabel: string;
}

export function ReaderReportsSection({
  reports,
  articles,
  currentUser,
  scopeLabel,
  onReviewArticle,
  onMarkUnderReview,
  onResolveReport,
  onEscalateReport,
  onDeleteArticle,
  headingId = 'reader-reports-heading',
  compactHeader = false,
  mode = 'full',
  onNavigateToReports,
  initialStatusFilter = 'all',
  onStatusFilterChange,
  availableDistrictIds,
  pageSize = 6,
}: ReaderReportsSectionProps) {
  const isOverview = mode === 'overview';
  const isSuperAdmin = currentUser.role === 'super_admin';

  // Full-mode filter & pagination state
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>(
    initialStatusFilter,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<'all' | ReportReason>('all');
  const [sortDirection, setSortDirection] = useState<ReportSortDirection>('latest');
  const [currentPage, setCurrentPage] = useState(1);

  // Sync external status param changes (e.g., arriving via overview summary cards)
  useEffect(() => {
    setStatusFilter(initialStatusFilter);
    setCurrentPage(1);
  }, [initialStatusFilter]);

  // Modals: View (complete details) & Review (moderation interface)
  const [viewReport, setViewReport] = useState<ArticleReport | null>(null);
  const [reviewReport, setReviewReport] = useState<ArticleReport | null>(null);
  const [moderationNote, setModerationNote] = useState('');
  const [moderationMode, setModerationMode] = useState<
    'resolve' | 'escalate' | 'delete' | null
  >(null);
  const [moderationError, setModerationError] = useState('');

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewReport(null);
        setReviewReport(null);
        setModerationMode(null);
        setModerationNote('');
        setModerationError('');
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, []);

  const metrics = useMemo(() => getReportMetrics(reports), [reports]);

  // Derive district options from props or actual report records
  const districtOptions = useMemo(() => {
    const ids =
      availableDistrictIds && availableDistrictIds.length > 0
        ? availableDistrictIds
        : Array.from(new Set(reports.map((r) => r.districtId)));
    return [...new Set(ids)].sort((a, b) =>
      getDistrictName(a).localeCompare(getDistrictName(b)),
    );
  }, [availableDistrictIds, reports]);

  // Reset district filter if active list no longer contains it
  useEffect(() => {
    if (districtFilter !== 'all' && !districtOptions.includes(districtFilter)) {
      setDistrictFilter('all');
      setCurrentPage(1);
    }
  }, [districtFilter, districtOptions]);

  const latestThreeReports = useMemo(
    () => getLatestReports(reports, 3),
    [reports],
  );

  const paginatedResult = useMemo(
    () =>
      filterAndPaginateReports(reports, {
        query: searchQuery,
        districtId: districtFilter,
        reason: reasonFilter,
        status: statusFilter,
        sortDirection,
        page: currentPage,
        pageSize,
      }),
    [
      reports,
      searchQuery,
      districtFilter,
      reasonFilter,
      statusFilter,
      sortDirection,
      currentPage,
      pageSize,
    ],
  );

  const displayedReports = isOverview
    ? latestThreeReports
    : paginatedResult.items;

  const findArticle = (articleId: string) =>
    articles.find((a) => a.id === articleId) ?? null;

  const handleStatusCardClick = (status: 'all' | ReportStatus) => {
    if (isOverview && onNavigateToReports) {
      onNavigateToReports(status);
      return;
    }
    setStatusFilter(status);
    setCurrentPage(1);
    if (onStatusFilterChange) {
      onStatusFilterChange(status);
    }
  };

  const openReviewModal = (report: ArticleReport) => {
    setReviewReport(report);
    setModerationMode(null);
    setModerationNote('');
    setModerationError('');
  };

  const handleModerationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewReport || !moderationMode) return;
    if (moderationMode === 'delete') {
      const trimmed = moderationNote.trim();
      if (!trimmed) {
        setModerationError('Please enter a reason before deleting this article.');
        return;
      }
      if (!onDeleteArticle) return;
      const result = onDeleteArticle(reviewReport.articleId, trimmed);
      if (!result.success) {
        setModerationError(result.error ?? 'Could not remove this article.');
        return;
      }
    } else if (moderationMode === 'resolve') {
      onResolveReport(reviewReport.id, moderationNote);
    } else {
      onEscalateReport(reviewReport.id, moderationNote);
    }
    setReviewReport(null);
    setModerationMode(null);
    setModerationNote('');
    setModerationError('');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    districtFilter !== 'all' ||
    reasonFilter !== 'all' ||
    statusFilter !== 'all' ||
    sortDirection !== 'latest';

  const resetFilters = () => {
    setSearchQuery('');
    setDistrictFilter('all');
    setReasonFilter('all');
    setSortDirection('latest');
    setCurrentPage(1);
    setStatusFilter('all');
    if (onStatusFilterChange) onStatusFilterChange('all');
  };

  const summaryCards: SummaryCardDef[] = [
    {
      id: 'all',
      label: 'All Reports',
      count: metrics.total,
      icon: <FileText className="h-4 w-4" aria-hidden="true" />,
      accentCard:
        'bg-[#F7FAF8] dark:bg-[#17211B] border-[#C9DDD0] dark:border-[#284434] hover:border-[#064B2F] dark:hover:border-[#7CE0A0]',
      accentIcon:
        'bg-[#E3F2E8] dark:bg-[#163624] text-[#064B2F] dark:text-[#7CE0A0]',
      accentCount: 'text-[#064B2F] dark:text-[#7CE0A0]',
      accentBorderActive:
        'ring-2 ring-[#064B2F] dark:ring-[#7CE0A0] border-[#064B2F] dark:border-[#7CE0A0]',
      ariaLabel: `All Reports: ${metrics.total}. Open all reports.`,
    },
    {
      id: 'new',
      label: 'New Reports',
      count: metrics.newCount,
      icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
      accentCard:
        'bg-[#FEF7F7] dark:bg-[#2A1818] border-[#F2C5C5] dark:border-[#6A2B2B] hover:border-[#B91C1C] dark:hover:border-[#FCA5A5]',
      accentIcon:
        'bg-[#FEE2E2] dark:bg-[#3B1616] text-[#991B1B] dark:text-[#FCA5A5]',
      accentCount: 'text-[#991B1B] dark:text-[#FCA5A5]',
      accentBorderActive:
        'ring-2 ring-[#B91C1C] dark:ring-[#FCA5A5] border-[#B91C1C] dark:border-[#FCA5A5]',
      ariaLabel: `New Reports: ${metrics.newCount}. Open newly submitted reports.`,
    },
    {
      id: 'under_review',
      label: 'Under Review',
      count: metrics.underReviewCount,
      icon: <Clock className="h-4 w-4" aria-hidden="true" />,
      accentCard:
        'bg-[#FFFBF0] dark:bg-[#28210E] border-[#EFE0A2] dark:border-[#634E16] hover:border-[#B58900] dark:hover:border-[#F5C400]',
      accentIcon:
        'bg-[#FEF3C7] dark:bg-[#382C0C] text-[#714D00] dark:text-[#F5C400]',
      accentCount: 'text-[#714D00] dark:text-[#F5C400]',
      accentBorderActive:
        'ring-2 ring-[#B58900] dark:ring-[#F5C400] border-[#B58900] dark:border-[#F5C400]',
      ariaLabel: `Under Review: ${metrics.underReviewCount}. Open reports currently under review.`,
    },
    {
      id: 'resolved',
      label: 'Resolved',
      count: metrics.resolvedCount,
      icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
      accentCard:
        'bg-[#F4FAF6] dark:bg-[#14251B] border-[#BDDCC6] dark:border-[#245939] hover:border-[#064B2F] dark:hover:border-[#7CE0A0]',
      accentIcon:
        'bg-[#E3F2E8] dark:bg-[#163624] text-[#064B2F] dark:text-[#7CE0A0]',
      accentCount: 'text-[#064B2F] dark:text-[#7CE0A0]',
      accentBorderActive:
        'ring-2 ring-[#064B2F] dark:ring-[#7CE0A0] border-[#064B2F] dark:border-[#7CE0A0]',
      ariaLabel: `Resolved: ${metrics.resolvedCount}. Open resolved reports.`,
    },
  ];

  // Live report reference for modals if status updates while open
  const activeReviewReport = reviewReport
    ? reports.find((r) => r.id === reviewReport.id) ?? reviewReport
    : null;
  const activeViewReport = viewReport
    ? reports.find((r) => r.id === viewReport.id) ?? viewReport
    : null;

  return (
    <section
      aria-labelledby={headingId}
      className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-2 border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[6px] p-5 sm:p-6 space-y-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
    >
      {/* 1. Header — Icon + Heading + View All Reports button (no subtitle/description) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-[#EEF5F0] dark:bg-[#1A2B20] border border-[#CBE0D2] dark:border-[#2B4A36] text-[#064B2F] dark:text-[#F5C400]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2
            id={headingId}
            className={`font-serif font-bold text-[#141A15] dark:text-white tracking-tight ${
              compactHeader ? 'text-xl sm:text-[22px]' : 'text-[22px]'
            }`}
          >
            Reader Reports
          </h2>
        </div>

        {isOverview && onNavigateToReports ? (
          <button
            type="button"
            onClick={() => onNavigateToReports('all')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] whitespace-nowrap"
          >
            View All Reports
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          !isOverview &&
          hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              Reset Filters
            </button>
          )
        )}
      </div>

      {/* 2. Four Interactive Report Summary Cards — Dashboard overview ONLY */}
      {isOverview && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          role="group"
          aria-label="Report status summary navigation"
        >
          {summaryCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => handleStatusCardClick(card.id)}
              aria-label={card.ariaLabel}
              className={`group flex flex-col justify-between min-h-[112px] p-4 text-left rounded-[6px] border transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${card.accentCard}`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4F5C51] dark:text-[#B4C0B6]">
                    {card.label}
                  </p>
                  <p
                    className={`mt-1.5 font-serif text-3xl font-bold leading-none tabular-nums ${card.accentCount}`}
                  >
                    {card.count}
                  </p>
                </div>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] ${card.accentIcon}`}
                >
                  {card.icon}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-black/8 dark:border-white/10 flex items-center justify-between text-[11px] font-semibold text-[#3C4B3E] dark:text-[#C5CFC7]">
                <span>Open reports</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* 3. Dedicated Reports Page Compact Status Tabs + Filters & Sort Toolbar (full mode only) */}
      {!isOverview && (
        <div className="space-y-3">
          <div
            className="flex flex-wrap items-center gap-1.5 text-xs"
            role="tablist"
            aria-label="Filter reports by status"
          >
            {(
              [
                { id: 'all', label: 'All', count: metrics.total },
                { id: 'new', label: 'New', count: metrics.newCount },
                { id: 'under_review', label: 'Under Review', count: metrics.underReviewCount },
                { id: 'escalated', label: 'Escalated', count: metrics.escalatedCount },
                { id: 'resolved', label: 'Resolved', count: metrics.resolvedCount },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleStatusCardClick(tab.id)}
                  className={`px-3 py-1.5 rounded-[4px] font-semibold border cursor-pointer whitespace-nowrap transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                    active
                      ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                      : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#C5CFC7] hover:border-[#064B2F]/50'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-[6px] bg-[#F8F5ED] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-2.5">
          <div className="relative xl:col-span-4">
            <label htmlFor="reports-search-input" className="sr-only">
              Search reports by article headline
            </label>
            <Search
              className="pointer-events-none h-4 w-4 text-[#626B64] dark:text-[#9CA89E] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="reports-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by article headline…"
              className="w-full h-9 pl-9 pr-3 text-xs rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-white placeholder:text-[#6B756D] focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            />
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="reports-district-filter" className="sr-only">
              Filter by district
            </label>
            <select
              id="reports-district-filter"
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9 px-2.5 text-xs rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-white focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <option value="all">All Districts</option>
              {districtOptions.map((dId) => (
                <option key={dId} value={dId}>
                  {getDistrictName(dId)}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="reports-reason-filter" className="sr-only">
              Filter by report reason
            </label>
            <select
              id="reports-reason-filter"
              value={reasonFilter}
              onChange={(e) => {
                setReasonFilter(e.target.value as 'all' | ReportReason);
                setCurrentPage(1);
              }}
              className="w-full h-9 px-2.5 text-xs rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-white focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <option value="all">All Reasons</option>
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="reports-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="reports-status-filter"
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value as 'all' | ReportStatus;
                setStatusFilter(next);
                setCurrentPage(1);
                if (onStatusFilterChange) onStatusFilterChange(next);
              }}
              className="w-full h-9 px-2.5 text-xs rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-white focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="under_review">Under Review</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="xl:col-span-2">
            <label htmlFor="reports-sort-select" className="sr-only">
              Sort reports
            </label>
            <select
              id="reports-sort-select"
              value={sortDirection}
              onChange={(e) => {
                setSortDirection(e.target.value as ReportSortDirection);
                setCurrentPage(1);
              }}
              className="w-full h-9 px-2.5 text-xs rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] text-[#141A15] dark:text-white focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
          </div>
        </div>
      )}

      {/* 4. Heading & Table */}
      <div className="space-y-3">
        {isOverview ? (
          <h3 className="font-serif text-[18px] font-bold text-[#141A15] dark:text-white tracking-tight">
            Latest Reports ({displayedReports.length})
          </h3>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#566159] dark:text-[#9CA89E]">
            <h3 className="font-serif text-[18px] font-bold text-[#141A15] dark:text-white tracking-tight">
              All Reports ({paginatedResult.totalItems})
            </h3>
            <span className="tabular-nums">
              Page {paginatedResult.currentPage} of {paginatedResult.totalPages}
            </span>
          </div>
        )}

        {displayedReports.length === 0 ? (
          <EmptyState
            title={reports.length === 0 ? 'No reports submitted.' : 'No matching reports found.'}
            description={
              reports.length === 0
                ? `There are currently no reports submitted for ${scopeLabel}.`
                : 'Try adjusting your search query or filters.'
            }
          />
        ) : (
          <div className="w-full overflow-x-auto border border-[#DFD9CC] dark:border-[#29322C] rounded-[6px] bg-white dark:bg-[#161C18]">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead className="bg-[#F8F5ED] dark:bg-[#141915] border-b border-[#DFD9CC] dark:border-[#29322C]">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB]"
                  >
                    Article
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] whitespace-nowrap"
                  >
                    District
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB]"
                  >
                    Reason
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] whitespace-nowrap"
                  >
                    Reported
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] whitespace-nowrap"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] whitespace-nowrap"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4D7] dark:divide-[#263029] text-sm">
                {displayedReports.map((report) => {
                  const targetArticle = findArticle(report.articleId);
                  return (
                    <tr
                      key={report.id}
                      className={
                        report.status === 'new'
                          ? 'bg-[#FFFDFD] dark:bg-[#201616] hover:bg-[#FEF2F2] dark:hover:bg-[#2B1919]'
                          : 'hover:bg-[#FAF8F3] dark:hover:bg-[#1E2520]'
                      }
                    >
                      {/* Article: thumbnail + headline + Article ID */}
                      <td className="px-4 py-3.5 min-w-[260px] max-w-[340px] align-middle">
                        <div className="flex items-start gap-3">
                          <div className="w-14 h-10 shrink-0 rounded-[4px] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#29322C]">
                            <EditorialImage
                              src={targetArticle?.coverImage ?? ''}
                              alt={report.articleTitle}
                              className="w-full h-full"
                              fallbackLabel={getDistrictName(report.districtId)}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#141A15] dark:text-white line-clamp-2 leading-snug">
                              {report.articleTitle}
                            </p>
                            <p className="mt-1 font-mono text-[11px] font-medium text-[#5A655C] dark:text-[#9CA89E]">
                              {report.articleId.toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* District */}
                      <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064B2F] dark:text-[#F5C400]">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {getDistrictName(report.districtId)}
                        </span>
                      </td>

                      {/* Reason */}
                      <td className="px-4 py-3.5 max-w-[210px] align-middle">
                        <ReportReasonBadge reason={report.reason} />
                      </td>

                      {/* Reported: relative time + actual submission date */}
                      <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                        <p className="text-xs font-semibold text-[#141A15] dark:text-white">
                          {formatRelativeTime(report.submittedAt)}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#5A655C] dark:text-[#9CA89E] tabular-nums">
                          {formatShortDate(report.submittedAt)}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                        <ReportStatusBadge status={report.status} />
                      </td>

                      {/* Actions: View & Review */}
                      <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewReport(report)}
                            aria-label={`View report details for ${report.articleTitle}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#243027] dark:text-[#DCE4DD] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openReviewModal(report)}
                            aria-label={`Review and moderate report for ${report.articleTitle}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                          >
                            <ShieldCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. Pagination (full mode only) */}
        {!isOverview && paginatedResult.totalPages > 1 && (
          <nav
            aria-label="Reports pagination"
            className="flex flex-wrap items-center justify-between gap-3 pt-1"
          >
            <p className="text-xs text-[#566159] dark:text-[#9CA89E] tabular-nums">
              Showing {(paginatedResult.currentPage - 1) * pageSize + 1}–
              {Math.min(
                paginatedResult.currentPage * pageSize,
                paginatedResult.totalItems,
              )}{' '}
              of {paginatedResult.totalItems} reports
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={paginatedResult.currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              {Array.from(
                { length: paginatedResult.totalPages },
                (_, idx) => idx + 1,
              ).map((pageNum) => {
                const isCurrent = pageNum === paginatedResult.currentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`min-w-[32px] h-8 px-2 text-xs font-semibold rounded-[4px] border cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[#064B2F] ${
                      isCurrent
                        ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                        : 'bg-white dark:bg-[#1A211C] border-[#CFC9BA] dark:border-[#39423A] text-[#243027] dark:text-[#DCE4DD] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={
                  paginatedResult.currentPage >= paginatedResult.totalPages
                }
                onClick={() =>
                  setCurrentPage((p) =>
                    Math.min(paginatedResult.totalPages, p + 1),
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* VIEW MODAL — Complete Report Details (Read-Only, Privacy-Protected) */}
      {activeViewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-detail-title"
        >
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
            <div className="px-5 py-4 border-b border-[#EAE4D7] dark:border-[#29322C] bg-[#F8F5ED] dark:bg-[#141915] flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#5A655C] dark:text-[#9CA89E]">
                    {activeViewReport.id.toUpperCase()}
                  </span>
                  <ReportStatusBadge status={activeViewReport.status} />
                </div>
                <h3
                  id="report-detail-title"
                  className="mt-1 font-serif text-xl font-bold text-[#141A15] dark:text-white"
                >
                  Report Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewReport(null)}
                aria-label="Close report details"
                className="p-1.5 rounded-[4px] text-[#5A655C] hover:text-[#141A15] dark:hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="p-3.5 rounded-[5px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C] flex items-start gap-3">
                <div className="w-16 h-12 shrink-0 rounded-[4px] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#29322C]">
                  <EditorialImage
                    src={findArticle(activeViewReport.articleId)?.coverImage ?? ''}
                    alt={activeViewReport.articleTitle}
                    className="w-full h-full"
                    fallbackLabel={getDistrictName(activeViewReport.districtId)}
                  />
                </div>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#064B2F] dark:text-[#F5C400]">
                    <span className="font-mono">
                      {activeViewReport.articleId.toUpperCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {getDistrictName(activeViewReport.districtId)}
                    </span>
                  </p>
                  <p className="mt-0.5 font-serif font-bold text-[#141A15] dark:text-white leading-snug">
                    {activeViewReport.articleTitle}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <dt className="text-[#5A655C] dark:text-[#9CA89E] font-medium">
                    Report Reason
                  </dt>
                  <dd className="mt-1">
                    <ReportReasonBadge reason={activeViewReport.reason} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5A655C] dark:text-[#9CA89E] font-medium">
                    Reported
                  </dt>
                  <dd className="mt-1 font-semibold text-[#141A15] dark:text-white">
                    {formatRelativeTime(activeViewReport.submittedAt)}
                    <span className="block font-mono text-[11px] font-normal text-[#5A655C] dark:text-[#9CA89E]">
                      {formatShortDate(activeViewReport.submittedAt)}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5A655C] dark:text-[#9CA89E] font-medium">
                    Reporter (Privacy-Protected)
                  </dt>
                  <dd className="mt-1 font-medium text-[#141A15] dark:text-white">
                    {getDisplayReporterName(
                      activeViewReport,
                      canAdminActOnReport(
                        currentUser,
                        activeViewReport.districtId,
                      ) || isSuperAdmin,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5A655C] dark:text-[#9CA89E] font-medium">
                    Masked Email
                  </dt>
                  <dd className="mt-1 font-mono text-[#141A15] dark:text-white">
                    {maskReporterEmail(
                      activeViewReport.reporterEmail,
                      activeViewReport.reporterIsAnonymous ||
                        !(
                          canAdminActOnReport(
                            currentUser,
                            activeViewReport.districtId,
                          ) || isSuperAdmin
                        ),
                    )}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]">
                  Reporter Explanation
                </p>
                <p className="mt-1 p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C] text-xs leading-relaxed text-[#2C3A2F] dark:text-[#D5DDD6]">
                  {activeViewReport.explanation ||
                    'No additional explanation provided.'}
                </p>
              </div>

              {activeViewReport.resolutionNote && (
                <div>
                  <p className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400]">
                    Editorial Review Note
                  </p>
                  <p className="mt-1 p-3 rounded-[4px] bg-[#EEF5F0] dark:bg-[#162C1E] border border-[#C3E0CC] dark:border-[#275437] text-xs leading-relaxed text-[#1B3A26] dark:text-[#D0E8D7]">
                    {activeViewReport.resolutionNote}
                    {activeViewReport.reviewedByName && (
                      <span className="block mt-1 text-[11px] opacity-80">
                        — {activeViewReport.reviewedByName}
                        {activeViewReport.reviewedAt
                          ? ` · ${formatShortDate(activeViewReport.reviewedAt)}`
                          : ''}
                      </span>
                    )}
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#EAE4D7] dark:border-[#29322C] flex flex-wrap items-center justify-end gap-2">
                {findArticle(activeViewReport.articleId) && (
                  <button
                    type="button"
                    onClick={() => {
                      const art = findArticle(activeViewReport.articleId);
                      setViewReport(null);
                      if (art) onReviewArticle(art);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EEF5F0] dark:hover:bg-[#193022] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                  >
                    Preview Article
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const r = activeViewReport;
                    setViewReport(null);
                    openReviewModal(r);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                >
                  Open Review
                </button>
                <button
                  type="button"
                  onClick={() => setViewReport(null)}
                  className="px-3.5 py-2 text-xs font-medium rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REVIEW MODAL — Moderation Interface for Selected Report */}
      {activeReviewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-review-title"
        >
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
            <div className="px-5 py-4 border-b border-[#EAE4D7] dark:border-[#29322C] bg-[#F8F5ED] dark:bg-[#141915] flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#5A655C] dark:text-[#9CA89E]">
                    {activeReviewReport.id.toUpperCase()}
                  </span>
                  <ReportStatusBadge status={activeReviewReport.status} />
                </div>
                <h3
                  id="report-review-title"
                  className="mt-1 font-serif text-xl font-bold text-[#141A15] dark:text-white"
                >
                  Moderate Reader Report
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewReport(null);
                  setModerationMode(null);
                  setModerationNote('');
                }}
                aria-label="Close moderation dialog"
                className="p-1.5 rounded-[4px] text-[#5A655C] hover:text-[#141A15] dark:hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="p-3.5 rounded-[5px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C] space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#064B2F] dark:text-[#F5C400]">
                      <span className="font-mono">
                        {activeReviewReport.articleId.toUpperCase()}
                      </span>{' '}
                      · {getDistrictName(activeReviewReport.districtId)}
                    </p>
                    <p className="mt-0.5 font-serif font-bold text-[#141A15] dark:text-white leading-snug">
                      {activeReviewReport.articleTitle}
                    </p>
                  </div>
                  {findArticle(activeReviewReport.articleId) && (
                    <button
                      type="button"
                      onClick={() => {
                        const art = findArticle(activeReviewReport.articleId);
                        setReviewReport(null);
                        setModerationMode(null);
                        if (art) onReviewArticle(art);
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EEF5F0] dark:hover:bg-[#193022] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Read Article
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ReportReasonBadge reason={activeReviewReport.reason} />
                  <span className="text-[11px] text-[#5A655C] dark:text-[#9CA89E]">
                    {getDisplayReporterName(
                      activeReviewReport,
                      canAdminActOnReport(
                        currentUser,
                        activeReviewReport.districtId,
                      ) || isSuperAdmin,
                    )}{' '}
                    (
                    {maskReporterEmail(
                      activeReviewReport.reporterEmail,
                      activeReviewReport.reporterIsAnonymous ||
                        !(
                          canAdminActOnReport(
                            currentUser,
                            activeReviewReport.districtId,
                          ) || isSuperAdmin
                        ),
                    )}
                    )
                  </span>
                </div>
                {activeReviewReport.explanation && (
                  <p className="text-xs leading-relaxed text-[#2C3A2F] dark:text-[#D5DDD6]">
                    {activeReviewReport.explanation}
                  </p>
                )}
              </div>

              {!canAdminActOnReport(
                currentUser,
                activeReviewReport.districtId,
              ) ? (
                <p className="text-xs text-[#5A655C] dark:text-[#9CA89E] p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C]">
                  You can view this report, but only an authorized admin
                  assigned to {getDistrictName(activeReviewReport.districtId)}{' '}
                  may change its status.
                </p>
              ) : activeReviewReport.status === 'resolved' ? (
                <div className="p-3 rounded-[4px] bg-[#EEF5F0] dark:bg-[#162C1E] border border-[#C3E0CC] dark:border-[#275437] text-xs text-[#1B3A26] dark:text-[#D0E8D7] space-y-1">
                  <p className="font-semibold">
                    This report has already been resolved.
                  </p>
                  {activeReviewReport.actionTaken === 'article_removed' && (
                    <p className="text-[#8A1C1C] dark:text-[#FCA5A5] font-medium">
                      Article removed
                      {activeReviewReport.reviewedByName
                        ? ` by ${activeReviewReport.reviewedByName}`
                        : ''}
                      .
                    </p>
                  )}
                  {activeReviewReport.deletionReason && (
                    <p>Deletion reason: {activeReviewReport.deletionReason}</p>
                  )}
                  {activeReviewReport.resolutionNote && (
                    <p>{activeReviewReport.resolutionNote}</p>
                  )}
                </div>
              ) : moderationMode ? (
                <form onSubmit={handleModerationSubmit} className="space-y-3">
                  {moderationMode === 'delete' && (
                    <div className="p-3 rounded-[4px] bg-[#FEE2E2] dark:bg-[#3B1616] border border-[#F5B7B7] dark:border-[#7A2A2A] text-xs text-[#7F1D1D] dark:text-[#FCA5A5] space-y-1">
                      <p className="font-semibold">
                        Confirm Article Removal
                      </p>
                      <p>
                        This article will be removed from all public feeds, search,
                        breaking news, saved lists, and direct URLs. Associated open
                        reports will be marked Resolved, and the original Author will
                        be notified with your reason.
                      </p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="report-moderation-note"
                      className="block text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]"
                    >
                      {moderationMode === 'delete'
                        ? 'Deletion reason (required) *'
                        : moderationMode === 'resolve'
                          ? 'Resolution note (optional)'
                          : 'Escalation context for Super Admin (optional)'}
                    </label>
                    <textarea
                      id="report-moderation-note"
                      rows={3}
                      required={moderationMode === 'delete'}
                      aria-invalid={Boolean(moderationError)}
                      value={moderationNote}
                      onChange={(e) => {
                        setModerationNote(e.target.value);
                        if (moderationError) setModerationError('');
                      }}
                      placeholder={
                        moderationMode === 'delete'
                          ? 'Explain why this article is being removed (e.g. verified false or misleading information)…'
                          : moderationMode === 'resolve'
                            ? 'Summarize verification outcome or correction made…'
                            : 'Explain why this report requires state-level review…'
                      }
                      className="w-full p-2.5 text-sm rounded-[4px] bg-white dark:bg-[#141915] border border-[#CFC9BA] dark:border-[#344036] focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                    />
                    {moderationError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]"
                      >
                        {moderationError}
                      </p>
                    )}
                  </div>
                  {moderationMode !== 'delete' && (
                    <p className="text-[11px] text-[#5A655C] dark:text-[#9CA89E]">
                      Updating report status does not automatically remove or
                      unpublish the article.
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4D7] dark:border-[#29322C]">
                    <button
                      type="button"
                      onClick={() => {
                        setModerationMode(null);
                        setModerationNote('');
                        setModerationError('');
                      }}
                      className="px-3.5 py-2 text-xs font-medium rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className={`px-4 py-2 text-xs font-semibold rounded-[4px] cursor-pointer ${
                        moderationMode === 'delete'
                          ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
                          : moderationMode === 'resolve'
                            ? 'bg-[#064B2F] hover:bg-[#003D26] text-white'
                            : 'bg-[#C2410C] hover:bg-[#9A3412] text-white'
                      }`}
                    >
                      {moderationMode === 'delete'
                        ? 'Confirm Delete Article'
                        : moderationMode === 'resolve'
                          ? 'Confirm Resolve'
                          : 'Confirm Escalation'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-[#5A655C] dark:text-[#9CA89E]">
                    Reported articles stay live until reviewed and acted on by
                    an authorized admin.
                  </p>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#EAE4D7] dark:border-[#29322C]">
                    {onDeleteArticle &&
                      canUserRemoveArticle(
                        currentUser,
                        findArticle(activeReviewReport.articleId),
                      ) && (
                        <button
                          type="button"
                          onClick={() => {
                            setModerationNote('');
                            setModerationError('');
                            setModerationMode('delete');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete Article
                        </button>
                      )}
                    {activeReviewReport.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => onMarkUnderReview(activeReviewReport.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#F5C400] hover:bg-[#E0B300] text-[#003D26] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark Under Review
                      </button>
                    )}
                    {activeReviewReport.status !== 'escalated' && (
                      <button
                        type="button"
                        onClick={() => {
                          setModerationNote('');
                          setModerationError('');
                          setModerationMode('escalate');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] border border-[#C2410C]/45 text-[#9A3412] dark:text-[#FDBA74] hover:bg-[#FFEDD5] dark:hover:bg-[#3A2210] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C2410C]"
                      >
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Escalate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setModerationNote('');
                        setModerationError('');
                        setModerationMode('resolve');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F]"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Resolve Report
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
