import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Lock,
  MapPin,
  Radio,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleStatus, UserRole } from '../../types';
import { DISTRICTS, OPERATIONAL_DISTRICTS, getDistrictName } from '../../mock/districts';
import {
  DistrictCoverageRow,
  canUserModerateArticle,
  formatShortDate,
  getDistrictAdminMap,
  getDistrictAssignmentSummary,
  getDistrictCoverageSummary,
} from '../../utils/newsLogic';
import { AdminStatCard, AdminTable, DashboardWelcomeHeader } from '../../components/admin/AdminWidgets';
import { ReaderReportsSection } from '../../components/admin/ReaderReportsSection';
import { RoleBadge, StatusBadge } from '../../components/common/StatusBadge';
import { ROLE_LABELS } from '../../styles/theme';
import { SearchBar } from '../../components/common/SearchBar';
import { EmptyState } from '../../components/common/States';
import { HeroCarousel } from '../../components/news/HeroCarousel';
import { BreakingNewsBanner } from '../../components/layout/BreakingNewsBanner';

type SuperTab =
  | 'overview'
  | 'users'
  | 'assignments'
  | 'articles'
  | 'reports'
  | 'breaking'
  | 'featured';

export function SuperAdminDashboard() {
  const {
    currentUser,
    users,
    articles,
    reports,
    breakingNews,
    assignDistricts,
    reassignDistrict,
    unassignDistrict,
    approveArticle,
    rejectArticle,
    removeArticle,
    toggleFeaturedArticle,
    toggleTopStoryArticle,
    updateBreakingNews,
    markReportUnderReview,
    resolveReport,
    escalateReportToSuperAdmin,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as SuperTab | null;
  const activeTab: SuperTab =
    rawTab &&
    ['overview', 'users', 'assignments', 'articles', 'reports', 'breaking', 'featured'].includes(rawTab)
      ? rawTab
      : 'overview';

  // User Management filters (synced with URL ?role=)
  const [userQuery, setUserQuery] = useState('');
  const roleParam = searchParams.get('role') as UserRole | 'all' | null;
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>(
    roleParam && ['reader', 'volunteer_author', 'district_admin', 'super_admin', 'all'].includes(roleParam)
      ? roleParam
      : 'all',
  );

  useEffect(() => {
    if (
      roleParam &&
      ['reader', 'volunteer_author', 'district_admin', 'super_admin', 'all'].includes(roleParam)
    ) {
      setRoleFilter(roleParam);
    } else if (activeTab === 'users' && !roleParam) {
      setRoleFilter('all');
    }
  }, [roleParam, activeTab]);

  // District Assignments form (strict 1-to-many exclusive ownership)
  const districtAdmins = useMemo(
    () => users.filter((u) => u.role === 'district_admin'),
    [users],
  );
  const districtAdminMap = useMemo(() => getDistrictAdminMap(users), [users]);

  const [selectedUserId, setSelectedUserId] = useState(
    districtAdmins[0]?.id ?? '',
  );
  const [selectedDistrictIds, setSelectedDistrictIds] = useState<string[]>(
    districtAdmins[0]?.assignedDistrictIds ?? [],
  );
  const [districtSearch, setDistrictSearch] = useState('');
  const [assignmentError, setAssignmentError] = useState('');

  // District Management coverage table filters (synced with URL ?filter=)
  type CoverageFilter = 'all' | 'assigned' | 'unassigned' | 'issues';
  const filterParam = searchParams.get('filter') as CoverageFilter | null;
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>(
    filterParam && ['all', 'assigned', 'unassigned', 'issues'].includes(filterParam)
      ? filterParam
      : 'all',
  );
  const [coverageSearch, setCoverageSearch] = useState('');

  // Assign / Reassign confirmation modal
  const [transferModal, setTransferModal] = useState<{
    districtId: string;
    districtName: string;
    currentAdmin: { id: string; name: string; email: string } | null;
    pendingArticlesCount: number;
    unresolvedReportsCount: number;
    proposedAdminId: string;
    error: string;
  } | null>(null);

  useEffect(() => {
    if (filterParam && ['all', 'assigned', 'unassigned', 'issues'].includes(filterParam)) {
      setCoverageFilter(filterParam);
    } else if (activeTab === 'assignments' && !filterParam) {
      setCoverageFilter('all');
    }
  }, [filterParam, activeTab]);

  // Keep selectedUserId synced when District Admins list hydrates
  useEffect(() => {
    if (!selectedUserId && districtAdmins[0]) {
      const initial = districtAdmins[0];
      setSelectedUserId(initial.id);
      setSelectedDistrictIds(initial.assignedDistrictIds ?? []);
    } else if (
      selectedUserId &&
      districtAdmins.length > 0 &&
      !districtAdmins.some((a) => a.id === selectedUserId)
    ) {
      const initial = districtAdmins[0];
      setSelectedUserId(initial.id);
      setSelectedDistrictIds(initial.assignedDistrictIds ?? []);
    }
  }, [districtAdmins, selectedUserId]);

  // Close reassignment modal on Escape key
  useEffect(() => {
    if (!transferModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTransferModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transferModal]);

  // Platform articles exclude private author drafts
  const platformArticles = useMemo(
    () => articles.filter((a) => a.status !== 'draft'),
    [articles],
  );

  // Article Management filters (synced with URL ?status=)
  const [artDistrictFilter, setArtDistrictFilter] = useState('all');
  const statusParam = searchParams.get('status') as ArticleStatus | 'all' | null;
  const [artStatusFilter, setArtStatusFilter] = useState<ArticleStatus | 'all'>(
    statusParam && ['pending', 'approved', 'rejected', 'removed', 'all'].includes(statusParam)
      ? statusParam
      : 'all',
  );
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);

  useEffect(() => {
    if (statusParam && ['pending', 'approved', 'rejected', 'removed', 'all'].includes(statusParam)) {
      setArtStatusFilter(statusParam);
    } else if (activeTab === 'articles' && !statusParam) {
      setArtStatusFilter('all');
    }
  }, [statusParam, activeTab]);

  // Breaking News form
  const publishedArticles = useMemo(
    () => platformArticles.filter((a) => a.status === 'approved'),
    [platformArticles],
  );
  const [breakingArticleId, setBreakingArticleId] = useState(
    breakingNews.articleId ?? publishedArticles[0]?.id ?? '',
  );
  const [breakingHeadline, setBreakingHeadline] = useState(
    breakingNews.headline || publishedArticles[0]?.title || '',
  );

  const featuredArticles = useMemo(
    () => publishedArticles.filter((a) => a.isFeatured),
    [publishedArticles],
  );

  const topStoryArticles = useMemo(
    () => publishedArticles.filter((a) => a.isTopStory),
    [publishedArticles],
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, userQuery, roleFilter]);

  const filteredOperationalDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return OPERATIONAL_DISTRICTS;
    return OPERATIONAL_DISTRICTS.filter((d) =>
      d.name.toLowerCase().includes(q),
    );
  }, [districtSearch]);

  const districtCoverageRows = useMemo(
    () =>
      getDistrictCoverageSummary(
        OPERATIONAL_DISTRICTS,
        users,
        platformArticles,
        reports,
      ),
    [users, platformArticles, reports],
  );

  const assignmentSummary = useMemo(
    () => getDistrictAssignmentSummary(districtCoverageRows),
    [districtCoverageRows],
  );
  const {
    totalDistricts: totalDistrictsCount,
    assignedDistricts: assignedDistrictsCount,
    unassignedDistricts: unassignedDistrictsCount,
    unassignedWithReports,
    unassignedWithPendingModeration,
    otherUnassigned,
    unassignedIssueRows,
    prioritizedRows: prioritizedCoverageRows,
  } = assignmentSummary;

  const filteredCoverageRows = useMemo(() => {
    const q = coverageSearch.trim().toLowerCase();
    return prioritizedCoverageRows.filter((row) => {
      if (coverageFilter === 'assigned' && row.status !== 'assigned') return false;
      if (coverageFilter === 'unassigned' && row.status !== 'unassigned') return false;
      if (
        coverageFilter === 'issues' &&
        !(
          row.status === 'unassigned' &&
          (row.pendingArticlesCount > 0 || row.unresolvedReportsCount > 0)
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.districtName.toLowerCase().includes(q) ||
        row.region.toLowerCase().includes(q) ||
        (row.assignedAdmin?.name.toLowerCase().includes(q) ?? false) ||
        (row.assignedAdmin?.email.toLowerCase().includes(q) ?? false)
      );
    });
  }, [prioritizedCoverageRows, coverageFilter, coverageSearch]);

  const filteredArticles = useMemo(() => {
    return platformArticles.filter((a) => {
      if (artDistrictFilter !== 'all' && a.districtId !== artDistrictFilter) return false;
      if (artStatusFilter !== 'all' && a.status !== artStatusFilter) return false;
      return true;
    });
  }, [platformArticles, artDistrictFilter, artStatusFilter]);

  if (!currentUser || currentUser.role !== 'super_admin') {
    return (
      <EmptyState
        title="Super Admin authorization required"
        description="Sign in using the Super Admin demonstration account (superadmin@tnvnews.demo) to manage users, district assignments, breaking news, and featured stories."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] text-white">
            Sign in as Super Admin
          </Link>
        }
      />
    );
  }

  const handleUserSelect = (id: string) => {
    setSelectedUserId(id);
    setAssignmentError('');
    const found = users.find((u) => u.id === id);
    if (found) {
      setSelectedDistrictIds(found.assignedDistrictIds ?? []);
    } else {
      setSelectedDistrictIds([]);
    }
  };

  const toggleDistrictChoice = (districtId: string) => {
    setAssignmentError('');
    const owner = districtAdminMap.get(districtId);
    if (owner && owner.id !== selectedUserId) {
      setAssignmentError(
        `${getDistrictName(districtId)} is already assigned to ${owner.name}. Remove the existing assignment first.`,
      );
      return;
    }
    setSelectedDistrictIds((prev) =>
      prev.includes(districtId)
        ? prev.filter((id) => id !== districtId)
        : [...prev, districtId],
    );
  };

  const handleAssignmentSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAssignmentError('');
    const result = assignDistricts(selectedUserId, selectedDistrictIds);
    if (!result.valid) {
      setAssignmentError(result.error ?? 'Invalid district assignment.');
    }
  };

  const handleRemoveSingleDistrict = (adminId: string, districtIdToRemove: string) => {
    setAssignmentError('');
    const result = unassignDistrict(districtIdToRemove);
    if (!result.valid) {
      setAssignmentError(result.error ?? 'Could not unassign district.');
      return;
    }
    if (selectedUserId === adminId) {
      setSelectedDistrictIds((prev) => prev.filter((id) => id !== districtIdToRemove));
    }
  };

  const openTransferModal = (row: DistrictCoverageRow) => {
    if (row.assignedAdmin) return;
    const fallbackCandidate = districtAdmins[0];
    setTransferModal({
      districtId: row.districtId,
      districtName: row.districtName,
      currentAdmin: null,
      pendingArticlesCount: row.pendingArticlesCount,
      unresolvedReportsCount: row.unresolvedReportsCount,
      proposedAdminId: fallbackCandidate?.id ?? '',
      error: '',
    });
  };

  const handleConfirmTransfer = () => {
    if (!transferModal) return;
    if (!transferModal.proposedAdminId) {
      setTransferModal({
        ...transferModal,
        error: 'Select a proposed admin to continue.',
      });
      return;
    }
    const res = reassignDistrict(transferModal.districtId, transferModal.proposedAdminId);
    if (!res.valid) {
      setTransferModal({
        ...transferModal,
        error: res.error ?? 'Could not complete district assignment.',
      });
      return;
    }
    // Keep the Assign District Admin form chips synchronized with the transfer
    if (selectedUserId === transferModal.currentAdmin?.id) {
      setSelectedDistrictIds((prev) => prev.filter((id) => id !== transferModal.districtId));
    } else if (selectedUserId === transferModal.proposedAdminId) {
      setSelectedDistrictIds((prev) =>
        prev.includes(transferModal.districtId) ? prev : [...prev, transferModal.districtId],
      );
    }
    setTransferModal(null);
  };

  const pendingTotal = platformArticles.filter((a) => a.status === 'pending').length;
  const urgentReportsCount = reports.filter(
    (r) => r.status === 'new' || r.status === 'escalated',
  ).length;

  const superHeadingMap: Record<SuperTab, string> = {
    overview: `Welcome Back, ${currentUser.name}!`,
    users: 'User Management',
    assignments: 'District Management',
    articles: 'Article Management',
    reports: 'Reader Reports',
    breaking: 'Breaking News',
    featured: 'Featured & Top Stories',
  };

  return (
    <div className="space-y-6">
      {/* Personalized Welcome Header on Dashboard; clean page heading on destination views */}
      <DashboardWelcomeHeader
        user={currentUser}
        heading={superHeadingMap[activeTab]}
        subtitle={
          activeTab === 'overview'
            ? undefined
            : `Welcome Back, ${currentUser.name}!`
        }
        actions={
          activeTab === 'overview' ? (
            <span
              className={`px-2.5 py-1 text-[11px] font-bold rounded-[4px] border whitespace-nowrap ${
                breakingNews.isActive
                  ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5] dark:bg-[#3A1919] dark:text-[#FCA5A5] dark:border-[#6F2A2A]'
                  : 'bg-[#F3EFE6] text-[#4F5D51] border-[#DFD9CC] dark:bg-[#232A24] dark:text-[#A4B0A6] dark:border-[#344036]'
              }`}
            >
              Breaking News: {breakingNews.isActive ? 'ACTIVE' : 'OFF'}
            </span>
          ) : undefined
        }
      />

      {/* Interactive Summary Navigation Cards — Dashboard Overview ONLY */}
      {activeTab === 'overview' && (
        <section aria-label="Platform summary navigation" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <AdminStatCard
          label="Total Users"
          value={users.length}
          icon={<Users className="h-4 w-4" />}
          helper="Open User Management"
          onClick={() => setSearchParams({ tab: 'users', role: 'all' })}
        />
        <AdminStatCard
          label="District Admins"
          value={districtAdmins.length}
          emphasis="darkGreen"
          icon={<ShieldCheck className="h-4 w-4" />}
          helper="View assigned admins"
          onClick={() => setSearchParams({ tab: 'users', role: 'district_admin' })}
        />
        <AdminStatCard
          label="Total Articles"
          value={platformArticles.length}
          icon={<FileText className="h-4 w-4" />}
          helper="Open Article Management"
          onClick={() => setSearchParams({ tab: 'articles', status: 'all' })}
        />
        <AdminStatCard
          label="Pending Review"
          value={pendingTotal}
          emphasis="yellow"
          icon={<Clock className="h-4 w-4" />}
          helper="Review awaiting articles"
          onClick={() => setSearchParams({ tab: 'articles', status: 'pending' })}
        />
        <AdminStatCard
          label="Published Articles"
          value={publishedArticles.length}
          emphasis="green"
          icon={<CheckCircle2 className="h-4 w-4" />}
          helper="Manage published stories"
          onClick={() => setSearchParams({ tab: 'articles', status: 'approved' })}
        />
        <AdminStatCard
          label="District Coverage"
          value={`${assignedDistrictsCount}/${totalDistrictsCount}`}
          emphasis="darkGreen"
          icon={<MapPin className="h-4 w-4" />}
          helper={`${unassignedDistrictsCount} unassigned`}
          onClick={() => setSearchParams({ tab: 'assignments' })}
        />
        <AdminStatCard
          label="Reader Reports"
          value={reports.length}
          emphasis={urgentReportsCount > 0 ? 'red' : 'neutral'}
          icon={<Flag className="h-4 w-4" />}
          helper={
            urgentReportsCount > 0
              ? `${urgentReportsCount} new or escalated`
              : 'All reports reviewed'
          }
          onClick={() => setSearchParams({ tab: 'reports' })}
        />
      </section>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {unassignedDistrictsCount > 0 && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4 rounded-[4px] bg-[#FEF8E2] dark:bg-[#2F2610] border border-[#E6C65A] dark:border-[#6A561A]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <AlertTriangle className="h-5 w-5 text-[#9A6700] dark:text-[#F5C400] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 space-y-1.5">
                  <p className="text-sm font-bold text-[#5C3D00] dark:text-[#FBE284]">
                    Pending District Assignments
                  </p>
                  <p className="text-xs font-medium text-[#5C3D00] dark:text-[#F6DC7F]">
                    {unassignedDistrictsCount} of {totalDistrictsCount} districts are currently unassigned and require administrative assignment.
                  </p>
                  <ul className="space-y-0.5 text-xs text-[#6B4E12] dark:text-[#E7D49A] list-disc list-inside">
                    {unassignedWithReports.length > 0 && (
                      <li>
                        <span>
                          {unassignedWithReports.length} unassigned{' '}
                          {unassignedWithReports.length === 1 ? 'district has' : 'districts have'} pending reports requiring immediate attention.
                        </span>{' '}
                        <span className="font-semibold text-[#5C3D00] dark:text-[#FBE284]">
                          (Priority:{' '}
                          {unassignedWithReports
                            .map((r) => {
                              const parts: string[] = [];
                              if (r.unresolvedReportsCount > 0) {
                                parts.push(
                                  `${r.unresolvedReportsCount} open ${r.unresolvedReportsCount === 1 ? 'report' : 'reports'}`,
                                );
                              }
                              if (r.pendingArticlesCount > 0) {
                                parts.push(
                                  `${r.pendingArticlesCount} pending ${r.pendingArticlesCount === 1 ? 'article' : 'articles'}`,
                                );
                              }
                              return `${r.districtName}: ${parts.join(', ')}`;
                            })
                            .join(' · ')}
                          )
                        </span>
                      </li>
                    )}
                    {unassignedWithPendingModeration.length > 0 && (
                      <li>
                        <span>
                          {unassignedWithPendingModeration.length} unassigned{' '}
                          {unassignedWithPendingModeration.length === 1 ? 'district has' : 'districts have'} pending moderation requirements.
                        </span>{' '}
                        <span className="font-semibold text-[#5C3D00] dark:text-[#FBE284]">
                          (
                          {unassignedWithPendingModeration
                            .map(
                              (r) =>
                                `${r.districtName}: ${r.pendingArticlesCount} pending ${r.pendingArticlesCount === 1 ? 'article' : 'articles'}`,
                            )
                            .join(' · ')}
                          )
                        </span>
                      </li>
                    )}
                    {otherUnassigned.length > 0 && (
                      <li>
                        {otherUnassigned.length} other{' '}
                        {otherUnassigned.length === 1 ? 'district is' : 'districts are'} awaiting administrative assignment.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'assignments', filter: 'unassigned' })}
                className="px-3.5 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white whitespace-nowrap shrink-0 cursor-pointer self-start"
              >
                Assign Admins
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
                Pending Moderation Queue
              </h2>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'articles', status: 'pending' })}
                className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400] hover:underline cursor-pointer"
              >
                Manage all
              </button>
            </div>
            <div className="divide-y divide-[#E7ECE5] dark:divide-[#29312B]">
              {platformArticles.filter((a) => a.status === 'pending').slice(0, 4).map((art) => (
                <div key={art.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{art.title}</p>
                    <p className="text-xs text-[#647366] dark:text-[#929F94]">
                      {getDistrictName(art.districtId)} · {art.authorName}
                    </p>
                  </div>
                  {canUserModerateArticle(currentUser, art) && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => approveArticle(art.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectArticle(art.id, 'Declined during Super Admin review.')}
                        className="px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#B91C1C] text-white cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {pendingTotal === 0 && (
                <p className="py-4 text-sm text-[#5B6B5E] dark:text-[#9CA89E]">
                  No pending submissions across Tamil Nadu districts.
                </p>
              )}
            </div>
          </div>

          <div className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-5 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
              Active Governance Controls
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">Breaking News Banner</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {breakingNews.isActive ? 'Currently active across the platform' : 'Inactive (Breaking News nav disabled)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'breaking' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                >
                  Configure
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">District Admin Assignments</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {districtAdmins.length} District Admins · {assignedDistrictsCount}/{totalDistrictsCount} assigned ({unassignedDistrictsCount} unassigned)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'assignments' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                >
                  Manage
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">Featured News & Top Stories</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {featuredArticles.length} featured · {topStoryArticles.length} top {topStoryArticles.length === 1 ? 'story' : 'stories'} (independent)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'articles', status: 'approved' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                >
                  Manage
                </button>
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div
            className="flex flex-wrap items-center gap-1.5 text-xs"
            role="tablist"
            aria-label="Filter users by role"
          >
            {(
              [
                { id: 'all', label: `All (${users.length})` },
                { id: 'reader', label: `Readers (${users.filter((u) => u.role === 'reader').length})` },
                { id: 'volunteer_author', label: `Authors (${users.filter((u) => u.role === 'volunteer_author').length})` },
                { id: 'district_admin', label: `District Admins (${districtAdmins.length})` },
                { id: 'super_admin', label: `Super Admins (${users.filter((u) => u.role === 'super_admin').length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={roleFilter === item.id}
                onClick={() => {
                  setRoleFilter(item.id);
                  setSearchParams(
                    item.id === 'all' ? { tab: 'users' } : { tab: 'users', role: item.id },
                  );
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold border cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                  roleFilter === item.id
                    ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                    : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#C5CFC7] hover:border-[#064B2F]/50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <SearchBar
              value={userQuery}
              onChange={setUserQuery}
              placeholder="Search users by name or email…"
              className="flex-1"
            />
          </div>

          <AdminTable
            caption="All registered users and read-only roles"
            headers={['Name', 'Email', 'Current Role', 'Assigned Districts', 'Author Access']}
          >
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#202621]">
                <td className="px-4 py-3 font-medium whitespace-nowrap">{u.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#556357] dark:text-[#A4B0A6] whitespace-nowrap">{u.email}</td>
                <td className="px-4 py-3 whitespace-nowrap"><RoleBadge role={u.role} /></td>
                <td className="px-4 py-3 text-xs text-[#3C4B3E] dark:text-[#C5CFC7] max-w-[260px]">
                  {u.assignedDistrictIds.length > 0
                    ? u.assignedDistrictIds.map(getDistrictName).join(', ')
                    : '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs">
                  {u.role === 'volunteer_author' ? (
                    <span className="font-semibold text-[#064B2F] dark:text-[#7CE0A0]">Enabled (Author)</span>
                  ) : (
                    <span className="text-[#8E9B90]">Denied</span>
                  )}
                </td>
              </tr>
            ))}
          </AdminTable>
        </div>
      )}

      {/* DISTRICT ASSIGNMENTS TAB */}
      {activeTab === 'assignments' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAssignmentSave}
              className="lg:col-span-5 bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-5 space-y-4"
            >
              <div>
                <h2 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
                  Assign District Admin
                </h2>
                <p className="text-xs text-[#626B64] dark:text-[#A4B0A6] mt-1 leading-relaxed">
                  One District Admin can manage multiple districts, and each district can have only one assigned District Admin at a time. To transfer a district to another Admin, remove the existing assignment first.
                </p>
              </div>

              {assignmentError && (
                <div role="alert" className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                  {assignmentError}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="assign-user" className="block text-xs font-semibold">
                  1. Select District Admin
                </label>
                <select
                  id="assign-user"
                  value={selectedUserId}
                  onChange={(e) => handleUserSelect(e.target.value)}
                  disabled={districtAdmins.length === 0}
                  className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] disabled:opacity-50"
                >
                  {districtAdmins.length === 0 ? (
                    <option value="">No District Admin accounts available</option>
                  ) : (
                    districtAdmins.map((admin) => (
                      <option key={admin.id} value={admin.id}>
                        {admin.name} ({admin.email})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    2. Assigned Districts ({selectedDistrictIds.length} selected)
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedDistrictIds([])}
                      className="text-[#991B1B] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Selected chips */}
                {selectedDistrictIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1B221D] border border-[#E5DFD2] dark:border-[#2A332C]">
                    {selectedDistrictIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleDistrictChoice(id)}
                        aria-label={`Remove ${getDistrictName(id)}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#064B2F] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#003D26]"
                      >
                        {getDistrictName(id)}
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="search"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder="Filter 35 Tamil Nadu districts…"
                  aria-label="Filter districts"
                  className="w-full h-9 px-3 text-xs rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
                />

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-[#5A685C] dark:text-[#9CA89E]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#064B2F] dark:bg-[#F5C400]" aria-hidden="true" />
                    Current
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#C6D1C4] dark:bg-[#49574C]" aria-hidden="true" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                    Assigned to another admin (disabled)
                  </span>
                </div>

                <div className="max-h-64 overflow-y-auto p-2 rounded-[4px] border border-[#CFD8CE] dark:border-[#344036] bg-[#FAF8F3] dark:bg-[#141815] space-y-1">
                  {filteredOperationalDistricts.map((d) => {
                    const owner = districtAdminMap.get(d.id);
                    const isOwnedByOther = Boolean(owner && owner.id !== selectedUserId);
                    const isCurrentForSelected = Boolean(owner && owner.id === selectedUserId);
                    const checked = selectedDistrictIds.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[3px] text-xs transition-colors ${
                          isOwnedByOther
                            ? 'bg-[#EFECE3]/60 dark:bg-[#1A201B] text-[#7D897F] dark:text-[#768278] cursor-not-allowed'
                            : checked
                              ? 'bg-[#EAF1EC] dark:bg-[#193022] text-[#064B2F] dark:text-[#F5C400] font-semibold cursor-pointer'
                              : 'hover:bg-[#EFECE3] dark:hover:bg-[#1E2620] cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked && !isOwnedByOther}
                            disabled={isOwnedByOther}
                            aria-disabled={isOwnedByOther}
                            onChange={() => toggleDistrictChoice(d.id)}
                            className="accent-[#064B2F] disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                          />
                          <span className="truncate">{d.name}</span>
                        </span>
                        {isOwnedByOther && owner ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7D6640] dark:text-[#D1BA86] shrink-0">
                            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Assigned to {owner.name}</span>
                          </span>
                        ) : isCurrentForSelected ? (
                          <span className="text-[11px] font-semibold text-[#064B2F] dark:text-[#7CE0A0] shrink-0">
                            Current
                          </span>
                        ) : (
                          <span className="text-[11px] font-normal text-[#5E6D60] dark:text-[#96A298] shrink-0">
                            Available
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white text-sm font-semibold cursor-pointer"
              >
                Save Assignment
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
                District Admins & Assigned Districts
              </h2>
              {districtAdmins.length === 0 ? (
                <EmptyState
                  title="No District Admins assigned"
                  description="Select a user on the left and assign one or more districts."
                />
              ) : (
                <AdminTable
                  caption="District Admins and their exclusive assigned districts"
                  headers={['Admin', 'Assigned Districts', 'Count', 'Action']}
                >
                  {districtAdmins.map((admin) => (
                    <tr key={admin.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E2520]">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-[#141A15] dark:text-white whitespace-nowrap">{admin.name}</p>
                        <p className="text-xs font-mono text-[#647366] dark:text-[#929F94] whitespace-nowrap">{admin.email}</p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        {admin.assignedDistrictIds.length === 0 ? (
                          <span className="text-xs text-[#8E9B90]">No districts assigned</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {admin.assignedDistrictIds.map((dId) => (
                              <span
                                key={dId}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#EAF1EC] dark:bg-[#193022] border border-[#BDDCC6] dark:border-[#2A593A] text-xs font-semibold text-[#064B2F] dark:text-[#7CE0A0]"
                              >
                                {getDistrictName(dId)}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSingleDistrict(admin.id, dId)}
                                  aria-label={`Unassign ${getDistrictName(dId)} from ${admin.name}`}
                                  title={`Unassign ${getDistrictName(dId)}`}
                                  className="hover:text-[#B91C1C] cursor-pointer"
                                >
                                  <X className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {admin.assignedDistrictIds.length}
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleUserSelect(admin.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EAF1EC] dark:hover:bg-[#193022] cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </AdminTable>
              )}
            </div>
          </div>

          {/* All 35 Operational Districts Coverage & Assignment Table */}
          <section aria-labelledby="all-districts-coverage-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="all-districts-coverage-heading"
                  className="font-serif text-xl font-bold text-[#141A15] dark:text-white"
                >
                  All {totalDistrictsCount} Operational Districts
                </h2>
                <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E] mt-0.5 tabular-nums">
                  Total Districts: <strong className="text-[#141A15] dark:text-white">{totalDistrictsCount}</strong>
                  {' · '}
                  Assigned Districts: <strong className="text-[#064B2F] dark:text-[#7CE0A0]">{assignedDistrictsCount}</strong>
                  {' · '}
                  Unassigned Districts: <strong className="text-[#92400E] dark:text-[#FCD34D]">{unassignedDistrictsCount}</strong>
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-1.5 text-xs"
                role="tablist"
                aria-label="Filter districts by assignment status"
              >
                {(
                  [
                    { id: 'all', label: `All (${totalDistrictsCount})` },
                    { id: 'assigned', label: `Assigned (${assignedDistrictsCount})` },
                    { id: 'unassigned', label: `Unassigned (${unassignedDistrictsCount})` },
                    { id: 'issues', label: `Pending Issues (${unassignedIssueRows.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={coverageFilter === item.id}
                    onClick={() => {
                      setCoverageFilter(item.id);
                      setSearchParams(
                        item.id === 'all'
                          ? { tab: 'assignments' }
                          : { tab: 'assignments', filter: item.id },
                      );
                    }}
                    className={`px-3 py-1.5 rounded-[4px] font-semibold border cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                      coverageFilter === item.id
                        ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                        : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#C5CFC7] hover:border-[#064B2F]/50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <SearchBar
              value={coverageSearch}
              onChange={setCoverageSearch}
              placeholder="Search districts by name, region, or assigned admin…"
            />

            {filteredCoverageRows.length === 0 ? (
              <EmptyState
                title="No matching districts"
                description="Try clearing the search query or selecting a different assignment status filter."
              />
            ) : (
              <AdminTable
                caption="Coverage and administrative assignment status across all 35 operational districts"
                headers={[
                  'District',
                  'Assigned Admin',
                  'Assignment Status',
                  'Pending Reviews',
                  'Unresolved Reports',
                  'Action',
                ]}
              >
                {filteredCoverageRows.map((row) => {
                  const isUnassigned = row.status === 'unassigned';
                  const hasPendingWarning = isUnassigned && row.pendingArticlesCount > 0;
                  const hasReportWarning = isUnassigned && row.unresolvedReportsCount > 0;
                  return (
                    <tr
                      key={row.districtId}
                      className={
                        isUnassigned
                          ? 'bg-[#FFFCF2] dark:bg-[#1D1B12] hover:bg-[#FDF6DD] dark:hover:bg-[#272315]'
                          : 'hover:bg-[#FAF8F3] dark:hover:bg-[#202621]'
                      }
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-semibold text-[#141A15] dark:text-white">{row.districtName}</p>
                        <p className="text-[11px] text-[#647366] dark:text-[#929F94]">{row.region}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {row.assignedAdmin ? (
                          <div>
                            <p className="text-sm font-medium text-[#141A15] dark:text-white">
                              {row.assignedAdmin.name}
                            </p>
                            <p className="text-[11px] font-mono text-[#647366] dark:text-[#929F94]">
                              {row.assignedAdmin.email}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs italic text-[#8C6D1F] dark:text-[#E7C968]">
                            No admin assigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isUnassigned ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-[#E6C65A] dark:border-[#6A561A] bg-[#FEF3C7] dark:bg-[#3A2D0C] text-[11px] font-semibold text-[#92400E] dark:text-[#FCD34D]">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Unassigned
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-[#BDDCC6] dark:border-[#2A593A] bg-[#EAF1EC] dark:bg-[#193022] text-[11px] font-semibold text-[#064B2F] dark:text-[#7CE0A0]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Assigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                        <span
                          className={
                            hasPendingWarning
                              ? 'inline-flex items-center gap-1 font-bold text-[#92400E] dark:text-[#FCD34D]'
                              : 'font-semibold text-[#2C3A2F] dark:text-[#D5DDD6]'
                          }
                        >
                          {row.pendingArticlesCount}
                          {hasPendingWarning && (
                            <span className="font-sans text-[10px] font-semibold">(needs admin)</span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                        <span
                          className={
                            hasReportWarning
                              ? 'inline-flex items-center gap-1 font-bold text-[#991B1B] dark:text-[#FCA5A5]'
                              : 'font-semibold text-[#2C3A2F] dark:text-[#D5DDD6]'
                          }
                        >
                          {row.unresolvedReportsCount}
                          {hasReportWarning && (
                            <span className="font-sans text-[10px] font-semibold">(unassigned)</span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isUnassigned ? (
                          <button
                            type="button"
                            onClick={() => openTransferModal(row)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors bg-[#064B2F] hover:bg-[#003D26] text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            Assign
                          </button>
                        ) : row.assignedAdmin ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveSingleDistrict(row.assignedAdmin!.id, row.districtId)
                            }
                            aria-label={`Remove ${row.assignedAdmin.name} from ${row.districtName}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors border border-[#B91C1C]/35 dark:border-[#FCA5A5]/45 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#341A1A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#B91C1C]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </AdminTable>
            )}
          </section>

          {/* Assign Unassigned District Modal */}
          {transferModal && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
              role="dialog"
              aria-modal="true"
              aria-labelledby="transfer-modal-title"
            >
              <div className="w-full max-w-xl bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] p-6 space-y-5 shadow-[0_12px_32px_rgba(0,0,0,0.25)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3
                      id="transfer-modal-title"
                      className="font-serif text-xl font-bold text-[#141A15] dark:text-white"
                    >
                      Assign District: {transferModal.districtName}
                    </h3>
                    <p className="text-xs text-[#647366] dark:text-[#929F94]">
                      {transferModal.pendingArticlesCount} pending{' '}
                      {transferModal.pendingArticlesCount === 1 ? 'review' : 'reviews'} ·{' '}
                      {transferModal.unresolvedReportsCount} unresolved reader{' '}
                      {transferModal.unresolvedReportsCount === 1 ? 'report' : 'reports'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTransferModal(null)}
                    aria-label="Close assignment confirmation dialog"
                    className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {transferModal.error && (
                  <div
                    role="alert"
                    className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {transferModal.error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-5 p-3 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#E5DFD2] dark:border-[#2C352E]">
                    <p className="uppercase tracking-wider text-[10px] font-bold text-[#647366] dark:text-[#929F94]">
                      Current Status
                    </p>
                    <p className="font-semibold text-sm text-[#92400E] dark:text-[#FCD34D] mt-1">
                      Unassigned
                    </p>
                  </div>

                  <div className="sm:col-span-7 p-3 rounded-[4px] bg-[#EAF1EC]/70 dark:bg-[#16291D] border border-[#BDDCC6] dark:border-[#2A593A]">
                    <label
                      htmlFor="proposed-admin-select"
                      className="block uppercase tracking-wider text-[10px] font-bold text-[#064B2F] dark:text-[#7CE0A0]"
                    >
                      Eligible District Admin
                    </label>
                    <select
                      id="proposed-admin-select"
                      value={transferModal.proposedAdminId}
                      onChange={(e) =>
                        setTransferModal({
                          ...transferModal,
                          proposedAdminId: e.target.value,
                          error: '',
                        })
                      }
                      className="mt-1.5 w-full h-9 px-2 text-xs font-medium rounded-[4px] bg-white dark:bg-[#141815] border border-[#9BBAA5] dark:border-[#3A6547] text-[#141A15] dark:text-white"
                    >
                      <option value="">Select District Admin…</option>
                      {districtAdmins.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({ROLE_LABELS[u.role]})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#FEF8E2] dark:bg-[#2F2610] border border-[#E6C65A] dark:border-[#6A561A] text-xs text-[#5C3D00] dark:text-[#F3DDA0] leading-relaxed flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#9A6700] dark:text-[#F5C400] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    {`Confirming assigns ${transferModal.districtName} to the selected District Admin without altering their existing district assignments or account role. `}
                    <strong>
                      All articles, reader reports, contributors, and moderation history will be preserved.
                    </strong>
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4D7] dark:border-[#29322C]">
                  <button
                    type="button"
                    onClick={() => setTransferModal(null)}
                    className="px-4 py-2 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#3F4C41] dark:text-[#C5CFC7] hover:bg-[#FAF8F3] dark:hover:bg-[#202621] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!transferModal.proposedAdminId}
                    onClick={handleConfirmTransfer}
                    className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer"
                  >
                    Confirm Assignment
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ARTICLE MANAGEMENT TAB */}
      {activeTab === 'articles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-1.5 text-xs"
              role="tablist"
              aria-label="Filter articles by status"
            >
              {(
                [
                  { id: 'all', label: `All (${platformArticles.length})` },
                  { id: 'pending', label: `Pending Review (${pendingTotal})` },
                  { id: 'approved', label: `Approved (${publishedArticles.length})` },
                  { id: 'rejected', label: `Rejected (${platformArticles.filter((a) => a.status === 'rejected').length})` },
                  ...(platformArticles.some((a) => a.status === 'removed')
                    ? [
                        {
                          id: 'removed' as const,
                          label: `Removed (${platformArticles.filter((a) => a.status === 'removed').length})`,
                        },
                      ]
                    : []),
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={artStatusFilter === item.id}
                  onClick={() => {
                    setArtStatusFilter(item.id);
                    setSearchParams(
                      item.id === 'all'
                        ? { tab: 'articles' }
                        : { tab: 'articles', status: item.id },
                    );
                  }}
                  className={`px-3 py-1.5 rounded-[4px] font-semibold border cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                    artStatusFilter === item.id
                      ? 'bg-[#064B2F] text-white border-[#064B2F] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400]'
                      : 'bg-white dark:bg-[#1A211C] border-[#DFD9CC] dark:border-[#2E3831] text-[#3F4C41] dark:text-[#C5CFC7] hover:border-[#064B2F]/50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <select
              value={artDistrictFilter}
              onChange={(e) => setArtDistrictFilter(e.target.value)}
              aria-label="Filter articles by district"
              className="h-9 px-3 text-xs font-medium rounded-[4px] bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036] focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <option value="all">All Districts</option>
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <AdminTable headers={['Article', 'District', 'Date', 'Status', 'Moderation']}>
            {filteredArticles.map((art: Article) => {
              const canModerate = canUserModerateArticle(currentUser, art);
              return (
                <tr key={art.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#202621]">
                  <td className="px-4 py-3 min-w-[240px] max-w-lg">
                    <Link to={`/article/${art.id}`} className="font-medium hover:text-[#064B2F] dark:hover:text-[#F5C400] line-clamp-2">
                      {art.title}
                    </Link>
                    <span className="text-[11px] text-[#647366] dark:text-[#929F94]">{art.authorName}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{getDistrictName(art.districtId)}</td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">{formatShortDate(art.submittedAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={art.status} /></td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {art.status === 'removed' ? (
                      <span className="text-xs text-[#8E9B90]">Removed</span>
                    ) : canModerate ? (
                      <div className="flex items-center gap-1.5">
                        {art.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => approveArticle(art.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#064B2F] text-white cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        {art.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => rejectArticle(art.id, 'Moderated by Super Admin.')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#B91C1C] text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-[#8E9B90]">Own article</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        </div>
      )}

      {/* PLATFORM-WIDE READER REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <ReaderReportsSection
            reports={reports}
            articles={platformArticles}
            currentUser={currentUser}
            scopeLabel="All Tamil Nadu Districts"
            mode="full"
            availableDistrictIds={DISTRICTS.filter((d) => !d.isGeneral).map((d) => d.id)}
            onReviewArticle={(art) => setPreviewArticle(art)}
            onMarkUnderReview={markReportUnderReview}
            onResolveReport={resolveReport}
            onEscalateReport={escalateReportToSuperAdmin}
            onDeleteArticle={removeArticle}
            headingId="super-reader-reports-heading"
            compactHeader
          />
          {previewArticle && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
              role="dialog"
              aria-modal="true"
              aria-label="Reported article preview"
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
                    <h3 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
                      {previewArticle.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewArticle(null)}
                    aria-label="Close preview"
                    className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <div className="space-y-2.5 text-sm text-[#2C3A2F] dark:text-[#D5DDD6] leading-relaxed">
                  {previewArticle.content.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#EAE4D7] dark:border-[#29322C] flex items-center justify-end gap-2">
                  <Link
                    to={`/article/${previewArticle.id}`}
                    className="px-3.5 py-2 text-xs font-semibold rounded-[4px] border border-[#064B2F]/35 dark:border-[#F5C400]/45 text-[#064B2F] dark:text-[#F5C400]"
                  >
                    Open Public Article
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPreviewArticle(null)}
                    className="px-3.5 py-2 text-xs font-medium rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BREAKING NEWS MANAGEMENT TAB */}
      {activeTab === 'breaking' && (
        <div className="space-y-6">
          <div className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-6 space-y-5 max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Radio className={`h-5 w-5 ${breakingNews.isActive ? 'text-[#DC2626]' : 'text-[#738275]'}`} />
                <h2 className="font-serif text-2xl font-bold text-[#141A15] dark:text-white">
                  Breaking News Controls
                </h2>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-bold rounded-[4px] border ${
                  breakingNews.isActive
                    ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5] dark:bg-[#3A1919] dark:text-[#FCA5A5] dark:border-[#6F2A2A]'
                    : 'bg-[#EEF2EC] text-[#4F5D51] border-[#CFD8CE] dark:bg-[#232A24] dark:text-[#A4B0A6]'
                }`}
              >
                Status: {breakingNews.isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="breaking-article" className="block text-xs font-semibold">
                Select Published Article
              </label>
              <select
                id="breaking-article"
                value={breakingArticleId}
                onChange={(e) => {
                  const id = e.target.value;
                  setBreakingArticleId(id);
                  const found = publishedArticles.find((a) => a.id === id);
                  if (found) setBreakingHeadline(found.title);
                }}
                className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              >
                {publishedArticles.map((art) => (
                  <option key={art.id} value={art.id}>
                    [{getDistrictName(art.districtId)}] {art.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="breaking-headline" className="block text-xs font-semibold">
                Breaking-News Banner Headline
              </label>
              <input
                id="breaking-headline"
                type="text"
                value={breakingHeadline}
                onChange={(e) => setBreakingHeadline(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  updateBreakingNews({
                    isActive: true,
                    headline: breakingHeadline || 'Urgent Tamil Nadu Volunteers Alert',
                    articleId: breakingArticleId || null,
                  })
                }
                className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#DC2626] hover:bg-[#B91C1C] text-white cursor-pointer"
              >
                Activate Breaking News
              </button>
              <button
                type="button"
                onClick={() =>
                  updateBreakingNews({
                    isActive: false,
                    headline: breakingHeadline,
                    articleId: breakingArticleId || null,
                  })
                }
                className="px-4 py-2 text-sm font-semibold rounded-[4px] border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#F2F5F0] dark:hover:bg-[#232A24] cursor-pointer"
              >
                Deactivate Banner
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#556357] dark:text-[#A4B0A6]">
              Breaking News Banner Preview (updates immediately above across the header)
            </p>
            <div className="border border-[#DCE2D9] dark:border-[#2B332C] rounded-[4px] overflow-hidden">
              {breakingNews.isActive ? (
                <BreakingNewsBanner />
              ) : (
                <div className="p-4 text-sm text-[#5B6B5E] dark:text-[#9CA89E] bg-white dark:bg-[#1A1E1B]">
                  Banner is currently hidden and the Breaking News navigation item is disabled.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FEATURED NEWS CAROUSEL TAB */}
      {activeTab === 'featured' && (
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-bold text-[#141A15] dark:text-white">
              Featured Hero Carousel Preview ({featuredArticles.length} active)
            </h2>
            <HeroCarousel articles={featuredArticles} />
          </div>

          <AdminTable headers={['Published Story', 'District', 'Featured', 'Top Story (Independent)']}>
            {publishedArticles.map((art) => (
              <tr key={art.id}>
                <td className="px-4 py-3 font-medium max-w-md">{art.title}</td>
                <td className="px-4 py-3 whitespace-nowrap">{getDistrictName(art.districtId)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleFeaturedArticle(art.id)}
                    aria-pressed={art.isFeatured}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                      art.isFeatured
                        ? 'bg-[#F5C400] text-[#003D26] hover:bg-[#E0B300]'
                        : 'border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#EFF4ED] dark:hover:bg-[#232A24]'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${art.isFeatured ? 'fill-current' : ''}`} />
                    {art.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleTopStoryArticle(art.id)}
                    aria-pressed={art.isTopStory}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors ${
                      art.isTopStory
                        ? 'bg-[#064B2F] text-white hover:bg-[#003D26]'
                        : 'border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#EFF4ED] dark:hover:bg-[#232A24]'
                    }`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {art.isTopStory ? 'Top Story' : 'Select'}
                  </button>
                </td>
              </tr>
            ))}
          </AdminTable>
        </div>
      )}
    </div>
  );
}
