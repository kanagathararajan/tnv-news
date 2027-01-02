import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  MapPin,
  Pencil,
  Radio,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleStatus, User, UserRole } from '../../types';
import { DISTRICTS, OPERATIONAL_DISTRICTS, getDistrictName } from '../../mock/districts';
import {
  DistrictCoverageRow,
  canUserModerateArticle,
  formatShortDate,
  getDistrictAssignmentSummary,
  getDistrictCoverageSummary,
} from '../../utils/newsLogic';
import { AdminStatCard, AdminTable, DashboardWelcomeHeader } from '../../components/admin/AdminWidgets';
import { ReaderReportsSection } from '../../components/admin/ReaderReportsSection';
import { UserDetails } from '../../components/admin/UserDetails';
import { RoleBadge, StatusBadge } from '../../components/common/StatusBadge';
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
    comments,
    reports,
    allNotifications,
    bookmarksByUser,
    breakingNews,
    reassignDistrict,
    confirmDistrictReassignment,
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
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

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

  // Existing District Admin accounts (strict fixed role)
  const districtAdmins = useMemo(
    () => users.filter((u) => u.role === 'district_admin'),
    [users],
  );

  // District Management table filters (synced with URL ?filter=)
  type CoverageFilter = 'all' | 'assigned' | 'unassigned' | 'reports';
  const rawFilterParam = searchParams.get('filter');
  const normalizeCoverageFilter = (val: string | null): CoverageFilter => {
    if (val === 'assigned' || val === 'unassigned' || val === 'reports') return val;
    if (val === 'issues') return 'reports';
    return 'all';
  };
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>(() =>
    normalizeCoverageFilter(rawFilterParam),
  );
  const [coverageSearch, setCoverageSearch] = useState('');

  // Compact Assign / Edit District Admin modal (hidden unless opened)
  const [districtModal, setDistrictModal] = useState<{
    mode: 'assign' | 'edit';
    districtId: string;
    districtName: string;
    region: string;
    currentAdmin: { id: string; name: string; email: string } | null;
    selectedAdminId: string;
    confirmStep: null | 'reassign' | 'remove';
    error: string;
  } | null>(null);

  useEffect(() => {
    if (activeTab === 'assignments') {
      setCoverageFilter(normalizeCoverageFilter(rawFilterParam));
    }
  }, [rawFilterParam, activeTab]);

  // Close assign/edit district admin modal on Escape key
  useEffect(() => {
    if (!districtModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDistrictModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [districtModal]);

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
  } = assignmentSummary;

  const alphabeticalCoverageRows = useMemo(
    () =>
      [...districtCoverageRows].sort((a, b) =>
        a.districtName.localeCompare(b.districtName),
      ),
    [districtCoverageRows],
  );

  const withReportsCount = useMemo(
    () => alphabeticalCoverageRows.filter((row) => row.unresolvedReportsCount > 0).length,
    [alphabeticalCoverageRows],
  );

  const filteredCoverageRows = useMemo(() => {
    const q = coverageSearch.trim().toLowerCase();
    return alphabeticalCoverageRows.filter((row) => {
      if (coverageFilter === 'assigned' && row.status !== 'assigned') return false;
      if (coverageFilter === 'unassigned' && row.status !== 'unassigned') return false;
      if (coverageFilter === 'reports' && row.unresolvedReportsCount === 0) return false;
      if (!q) return true;
      return (
        row.districtName.toLowerCase().includes(q) ||
        row.region.toLowerCase().includes(q) ||
        (row.assignedAdmin?.name.toLowerCase().includes(q) ?? false) ||
        (row.assignedAdmin?.email.toLowerCase().includes(q) ?? false)
      );
    });
  }, [alphabeticalCoverageRows, coverageFilter, coverageSearch]);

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
        description="Sign in using a Super Admin account to manage users, district assignments, breaking news, and featured stories."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] text-white">
            Sign in as Super Admin
          </Link>
        }
      />
    );
  }

  const openDistrictModal = (row: DistrictCoverageRow) => {
    if (row.assignedAdmin) {
      setDistrictModal({
        mode: 'edit',
        districtId: row.districtId,
        districtName: row.districtName,
        region: row.region,
        currentAdmin: {
          id: row.assignedAdmin.id,
          name: row.assignedAdmin.name,
          email: row.assignedAdmin.email,
        },
        selectedAdminId: row.assignedAdmin.id,
        confirmStep: null,
        error: '',
      });
    } else {
      setDistrictModal({
        mode: 'assign',
        districtId: row.districtId,
        districtName: row.districtName,
        region: row.region,
        currentAdmin: null,
        selectedAdminId: '',
        confirmStep: null,
        error: '',
      });
    }
  };

  const handleDistrictModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!districtModal) return;

    if (!districtModal.selectedAdminId) {
      setDistrictModal({
        ...districtModal,
        error: 'Please select a District Admin to assign.',
      });
      return;
    }

    if (districtModal.mode === 'assign') {
      const res = reassignDistrict(
        districtModal.districtId,
        districtModal.selectedAdminId,
      );
      if (!res.valid) {
        setDistrictModal({
          ...districtModal,
          error: res.error ?? 'Could not assign this District Admin.',
        });
        return;
      }
      setDistrictModal(null);
      return;
    }

    // Edit mode: prevent duplicate redundant assignment
    if (districtModal.currentAdmin?.id === districtModal.selectedAdminId) {
      setDistrictModal({
        ...districtModal,
        error: `${districtModal.currentAdmin.name} is already assigned to ${districtModal.districtName}. Select another admin or remove the assignment.`,
      });
      return;
    }

    // Require explicit confirmation before reassigning an existing district
    if (districtModal.confirmStep !== 'reassign') {
      setDistrictModal({
        ...districtModal,
        confirmStep: 'reassign',
        error: '',
      });
      return;
    }

    const res = confirmDistrictReassignment(
      districtModal.districtId,
      districtModal.selectedAdminId,
    );
    if (!res.valid) {
      setDistrictModal({
        ...districtModal,
        confirmStep: null,
        error: res.error ?? 'Could not reassign this district.',
      });
      return;
    }
    setDistrictModal(null);
  };

  const handleConfirmRemoval = () => {
    if (!districtModal) return;
    const res = unassignDistrict(districtModal.districtId);
    if (!res.valid) {
      setDistrictModal({
        ...districtModal,
        confirmStep: null,
        error: res.error ?? 'Could not remove assignment.',
      });
      return;
    }
    setDistrictModal(null);
  };

  const selectedModalAdmin = districtModal
    ? districtAdmins.find((a) => a.id === districtModal.selectedAdminId) ?? null
    : null;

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
            : activeTab === 'assignments'
              ? `Manage all ${totalDistrictsCount} operational districts and their assigned district admins.`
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

          {filteredUsers.length === 0 ? (
            <EmptyState
              title={users.length === 0 ? 'No users registered.' : 'No matching users'}
              description={
                users.length === 0
                  ? 'Registered accounts will appear here once connected to a backend or created.'
                  : 'Try adjusting your role filter or search query.'
              }
            />
          ) : (
          <AdminTable
            caption="All registered users and read-only roles"
            headers={['Name', 'Email', 'Current Role', 'Assigned Districts', 'Author Access', 'Action']}
          >
            {filteredUsers.map((u) => {
              const isExpanded = expandedUserId === u.id;
              const panelId = `user-details-panel-${u.id}`;
              const toggleRow = () =>
                setExpandedUserId((prev) => (prev === u.id ? null : u.id));

              return [
                <tr
                  key={u.id}
                  onClick={toggleRow}
                  className={`cursor-pointer transition-colors ${
                    isExpanded
                      ? 'bg-[#EFF5F0] dark:bg-[#1B261F]'
                      : 'hover:bg-[#FAF8F3] dark:hover:bg-[#202621]'
                  }`}
                >
                  <td className="px-4 py-3 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleRow();
                      }}
                      className="inline-flex items-center gap-1.5 text-left font-medium text-[#141A15] dark:text-white hover:text-[#064B2F] dark:hover:text-[#F5C400] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
                    >
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 text-[#064B2F] dark:text-[#F5C400] transition-transform duration-150 ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{u.name}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#556357] dark:text-[#A4B0A6] whitespace-nowrap">
                    {u.email}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <RoleBadge role={u.role} />
                  </td>
                  <td className="px-4 py-3 text-xs text-[#3C4B3E] dark:text-[#C5CFC7] max-w-[260px]">
                    {u.assignedDistrictIds.length > 0
                      ? u.assignedDistrictIds.map(getDistrictName).join(', ')
                      : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    {u.role === 'volunteer_author' ? (
                      <span className="font-semibold text-[#064B2F] dark:text-[#7CE0A0]">
                        Enabled (Author)
                      </span>
                    ) : (
                      <span className="text-[#8E9B90]">Denied</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleRow();
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap rounded-[4px] border cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                        isExpanded
                          ? 'bg-[#064B2F] text-white border-[#064B2F] hover:bg-[#003D26] dark:bg-[#F5C400] dark:text-[#003D26] dark:border-[#F5C400] dark:hover:bg-[#E0B300]'
                          : 'border-[#CFC9BA] dark:border-[#39423A] text-[#064B2F] dark:text-[#F5C400] bg-white dark:bg-[#1E2520] hover:bg-[#E7F4EC] dark:hover:bg-[#232F27]'
                      }`}
                    >
                      {isExpanded ? 'Hide Details' : 'Details'}
                    </button>
                  </td>
                </tr>,
                isExpanded ? (
                  <tr key={`${u.id}-details`} id={panelId} className="bg-transparent">
                    <td colSpan={6} className="p-0 border-0">
                      <UserDetails
                        user={u}
                        users={users}
                        articles={articles}
                        comments={comments}
                        reports={reports}
                        bookmarksByUser={bookmarksByUser}
                        notifications={allNotifications}
                        breakingNews={breakingNews}
                      />
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </AdminTable>
          )}
        </div>
      )}

      {/* DISTRICT MANAGEMENT TAB — Single central table of all 35 districts + compact Assign/Edit modal */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {/* Search & Dynamic Status Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SearchBar
              value={coverageSearch}
              onChange={setCoverageSearch}
              placeholder="Search districts by name, region, or assigned admin…"
              className="w-full lg:max-w-md"
            />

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
                  { id: 'reports', label: `With Reports (${withReportsCount})` },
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

          {/* Single Central Table of All 35 Operational Districts */}
          {filteredCoverageRows.length === 0 ? (
            <EmptyState
              title="No matching districts"
              description="Try clearing the search query or selecting a different assignment status filter."
            />
          ) : (
            <AdminTable
              caption="All 35 operational Tamil Nadu districts and their assigned district admins"
              headers={[
                '#',
                'District',
                'Assigned Admin',
                'Assignment Status',
                'Pending Reviews',
                'Unresolved Reports',
                'Action',
              ]}
            >
              {filteredCoverageRows.map((row, idx) => {
                const isUnassigned = row.status === 'unassigned';
                const hasUnresolvedReports = row.unresolvedReportsCount > 0;
                const hasPendingReviews = row.pendingArticlesCount > 0;
                return (
                  <tr
                    key={row.districtId}
                    className="h-[62px] bg-white dark:bg-[#161C18] hover:bg-[#FAF8F3] dark:hover:bg-[#1F2621] transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[#647366] dark:text-[#929F94] tabular-nums w-12">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-[13.5px] text-[#141A15] dark:text-white leading-tight">
                        {row.districtName}
                      </p>
                      <p className="text-[11px] text-[#647366] dark:text-[#929F94] mt-0.5 leading-tight">
                        {row.region}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.assignedAdmin ? (
                        <div>
                          <p className="text-[13px] font-medium text-[#141A15] dark:text-white leading-tight">
                            {row.assignedAdmin.name}
                          </p>
                          <p className="text-[11px] font-mono text-[#647366] dark:text-[#929F94] mt-0.5 leading-tight">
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
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] border border-[#E6C65A] dark:border-[#6A561A] bg-[#FEF3C7] dark:bg-[#3A2D0C] text-[11px] font-semibold text-[#92400E] dark:text-[#FCD34D]">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Unassigned
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] border border-[#BDDCC6] dark:border-[#2A593A] bg-[#EAF1EC] dark:bg-[#193022] text-[11px] font-semibold text-[#064B2F] dark:text-[#7CE0A0]">
                          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Assigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                      <span
                        className={
                          hasPendingReviews
                            ? 'inline-flex items-center gap-1 font-bold text-[#92400E] dark:text-[#FCD34D]'
                            : 'font-medium text-[#4F5D51] dark:text-[#9CA89E]'
                        }
                      >
                        {row.pendingArticlesCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">
                      {hasUnresolvedReports ? (
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                          <span
                            className="h-2 w-2 rounded-full bg-[#DC2626] shrink-0"
                            aria-hidden="true"
                          />
                          {row.unresolvedReportsCount}
                        </span>
                      ) : (
                        <span className="font-medium text-[#4F5D51] dark:text-[#9CA89E]">
                          0
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isUnassigned ? (
                        <button
                          type="button"
                          onClick={() => openDistrictModal(row)}
                          aria-label={`Assign District Admin for ${row.districtName}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors bg-[#064B2F] hover:bg-[#003D26] text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Assign
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openDistrictModal(row)}
                          aria-label={`Edit District Admin assignment for ${row.districtName}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] cursor-pointer transition-colors border border-[#064B2F]/40 dark:border-[#F5C400]/45 bg-white dark:bg-[#161C18] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EAF1EC] dark:hover:bg-[#193022] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </AdminTable>
          )}

          {/* Compact Centered Assign / Edit District Admin Modal (appears ONLY when triggered) */}
          {districtModal && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              role="dialog"
              aria-modal="true"
              aria-labelledby="district-assign-modal-title"
              onClick={(e) => {
                if (e.target === e.currentTarget) setDistrictModal(null);
              }}
            >
              <form
                onSubmit={handleDistrictModalSubmit}
                className="w-full max-w-md bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] border-t-[3px] border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[6px] p-6 space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.22)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      id="district-assign-modal-title"
                      className="font-serif text-xl font-bold text-[#141A15] dark:text-white"
                    >
                      Assign District Admin
                    </h2>
                    <p className="text-xs text-[#626B64] dark:text-[#9CA89E] mt-0.5">
                      {districtModal.mode === 'edit'
                        ? 'Update or remove the assigned administrator for this district.'
                        : 'Select an authorized District Admin to manage this district.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDistrictModal(null)}
                    aria-label="Close Assign District Admin dialog"
                    className="p-1 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {districtModal.error && (
                  <div
                    role="alert"
                    className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {districtModal.error}
                  </div>
                )}

                <div className="space-y-3.5">
                  {/* 1. District Name (read-only) */}
                  <div className="space-y-1">
                    <label
                      htmlFor="modal-district-name"
                      className="block text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]"
                    >
                      District
                    </label>
                    <input
                      id="modal-district-name"
                      type="text"
                      readOnly
                      value={`${districtModal.districtName} (${districtModal.region} Zone)`}
                      className="w-full h-10 px-3 text-sm font-medium rounded-[4px] bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#2E3831] text-[#141A15] dark:text-[#E5ECE6] cursor-default"
                    />
                  </div>

                  {/* 2. Select District Admin dropdown */}
                  <div className="space-y-1">
                    <label
                      htmlFor="modal-district-admin-select"
                      className="block text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]"
                    >
                      Select District Admin
                    </label>
                    <select
                      id="modal-district-admin-select"
                      value={districtModal.selectedAdminId}
                      disabled={districtModal.confirmStep === 'remove' || districtAdmins.length === 0}
                      onChange={(e) =>
                        setDistrictModal({
                          ...districtModal,
                          selectedAdminId: e.target.value,
                          confirmStep: null,
                          error: '',
                        })
                      }
                      className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036] text-[#141A15] dark:text-white focus:outline-none focus:border-[#064B2F] dark:focus:border-[#F5C400] disabled:opacity-60"
                    >
                      <option value="">
                        {districtAdmins.length === 0
                          ? 'No District Admin accounts available'
                          : 'Select District Admin…'}
                      </option>
                      {districtAdmins.map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Admin Email (automatically populated) */}
                  <div className="space-y-1">
                    <label
                      htmlFor="modal-district-admin-email"
                      className="block text-xs font-semibold text-[#2A332C] dark:text-[#DCE4DD]"
                    >
                      Admin Email
                    </label>
                    <input
                      id="modal-district-admin-email"
                      type="text"
                      readOnly
                      value={selectedModalAdmin?.email ?? ''}
                      placeholder="Displayed automatically after selecting an admin"
                      className="w-full h-10 px-3 text-sm font-mono rounded-[4px] bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#DFD9CC] dark:border-[#2E3831] text-[#3C4B3E] dark:text-[#C5CFC7] placeholder:font-sans placeholder:text-xs placeholder:text-[#8A958C] cursor-default"
                    />
                  </div>
                </div>

                {/* Inline Confirmation Banner for Reassignment or Removal */}
                {districtModal.confirmStep === 'reassign' && selectedModalAdmin && districtModal.currentAdmin && (
                  <div
                    role="status"
                    className="p-3 rounded-[4px] bg-[#FEF8E2] dark:bg-[#2F2610] border border-[#E6C65A] dark:border-[#6A561A] text-xs text-[#5C3D00] dark:text-[#F3DDA0] leading-relaxed"
                  >
                    Confirm reassigning <strong>{districtModal.districtName}</strong> from{' '}
                    <strong>{districtModal.currentAdmin.name}</strong> to{' '}
                    <strong>{selectedModalAdmin.name}</strong>? Existing articles and reports remain preserved.
                  </div>
                )}

                {districtModal.confirmStep === 'remove' && districtModal.currentAdmin && (
                  <div
                    role="status"
                    className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed"
                  >
                    Confirm removing <strong>{districtModal.currentAdmin.name}</strong> from{' '}
                    <strong>{districtModal.districtName}</strong>? The district will become Unassigned while preserving all articles and reports.
                  </div>
                )}

                {/* Modal Footer Actions */}
                <div className="pt-3 border-t border-[#EAE4D7] dark:border-[#29322C] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    {districtModal.mode === 'edit' && districtModal.confirmStep === null && (
                      <button
                        type="button"
                        onClick={() =>
                          setDistrictModal({
                            ...districtModal,
                            confirmStep: 'remove',
                            error: '',
                          })
                        }
                        className="px-2.5 py-2 text-xs font-semibold rounded-[4px] text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#341A1A] cursor-pointer transition-colors"
                      >
                        Remove Assignment
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    {districtModal.confirmStep === 'remove' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setDistrictModal({ ...districtModal, confirmStep: null })
                          }
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#3F4C41] dark:text-[#C5CFC7] hover:bg-[#FAF8F3] dark:hover:bg-[#202621] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmRemoval}
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer"
                        >
                          Confirm Removal
                        </button>
                      </>
                    ) : districtModal.confirmStep === 'reassign' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setDistrictModal({ ...districtModal, confirmStep: null })
                          }
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#3F4C41] dark:text-[#C5CFC7] hover:bg-[#FAF8F3] dark:hover:bg-[#202621] cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
                        >
                          Confirm Reassignment
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setDistrictModal(null)}
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] border border-[#CFC9BA] dark:border-[#39423A] text-[#3F4C41] dark:text-[#C5CFC7] hover:bg-[#FAF8F3] dark:hover:bg-[#202621] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={!districtModal.selectedAdminId}
                          className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer"
                        >
                          {districtModal.mode === 'edit' ? 'Save Changes' : 'Assign Admin'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </form>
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

          {filteredArticles.length === 0 ? (
            <EmptyState
              title={
                artStatusFilter === 'pending'
                  ? 'No pending articles.'
                  : platformArticles.length === 0
                    ? 'No articles available.'
                    : 'No matching articles'
              }
              description={
                platformArticles.length === 0
                  ? 'Submitted and published articles across Tamil Nadu will appear here.'
                  : 'Try changing the status or district filter.'
              }
            />
          ) : (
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
          )}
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

          {publishedArticles.length === 0 ? (
            <EmptyState
              title="No articles available."
              description="Approved and published articles can be selected for Featured News and Top Stories here."
            />
          ) : (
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
          )}
        </div>
      )}
    </div>
  );
}
