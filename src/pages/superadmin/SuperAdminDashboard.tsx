import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookmarkCheck, Check, Radio, Star, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Article, ArticleStatus, UserRole } from '../../types';
import { DISTRICTS, OPERATIONAL_DISTRICTS, getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import { AdminStatCard, AdminTable } from '../../components/admin/AdminWidgets';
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
  | 'breaking'
  | 'featured';

export function SuperAdminDashboard() {
  const {
    currentUser,
    users,
    articles,
    breakingNews,
    updateUserRole,
    assignDistricts,
    approveArticle,
    rejectArticle,
    toggleFeaturedArticle,
    toggleTopStoryArticle,
    updateBreakingNews,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as SuperTab) || 'overview';

  // User Management filters
  const [userQuery, setUserQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');

  // District Assignments form
  const districtAdmins = useMemo(
    () => users.filter((u) => u.role === 'district_admin'),
    [users],
  );
  const [selectedAdminId, setSelectedAdminId] = useState(
    districtAdmins[0]?.id ?? '',
  );
  const [primaryDistrict, setPrimaryDistrict] = useState(
    districtAdmins[0]?.primaryDistrictId ?? 'chennai',
  );
  const [secondaryDistrict, setSecondaryDistrict] = useState(
    districtAdmins[0]?.secondaryDistrictId ?? '',
  );
  const [assignmentError, setAssignmentError] = useState('');

  // Article Management filters
  const [artDistrictFilter, setArtDistrictFilter] = useState('all');
  const [artStatusFilter, setArtStatusFilter] = useState<ArticleStatus | 'all'>('all');

  // Breaking News form
  const publishedArticles = useMemo(
    () => articles.filter((a) => a.status === 'approved'),
    [articles],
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

  const coveredDistrictCount = useMemo(
    () =>
      new Set(
        publishedArticles
          .filter((a) => a.districtId !== 'general-tn')
          .map((a) => a.districtId),
      ).size,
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

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (artDistrictFilter !== 'all' && a.districtId !== artDistrictFilter) return false;
      if (artStatusFilter !== 'all' && a.status !== artStatusFilter) return false;
      return true;
    });
  }, [articles, artDistrictFilter, artStatusFilter]);

  if (!currentUser || currentUser.role !== 'super_admin') {
    return (
      <EmptyState
        title="Super Admin authorization required"
        description="Sign in using the Super Admin demonstration account (superadmin@tnvnews.demo) to manage users, district assignments, breaking news, and featured stories."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white">
            Sign in as Super Admin
          </Link>
        }
      />
    );
  }

  const handleAdminSelect = (id: string) => {
    setSelectedAdminId(id);
    setAssignmentError('');
    const found = districtAdmins.find((a) => a.id === id);
    if (found) {
      setPrimaryDistrict(found.primaryDistrictId ?? 'chennai');
      setSecondaryDistrict(found.secondaryDistrictId ?? '');
    }
  };

  const handleAssignmentSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAssignmentError('');
    const result = assignDistricts(
      selectedAdminId,
      primaryDistrict,
      secondaryDistrict || null,
    );
    if (!result.valid) {
      setAssignmentError(result.error ?? 'Invalid district assignment.');
    }
  };

  const pendingTotal = articles.filter((a) => a.status === 'pending').length;

  const tabs: { id: SuperTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'users', label: 'User Management' },
    { id: 'assignments', label: 'District Assignments' },
    { id: 'articles', label: 'Article Management' },
    { id: 'breaking', label: 'Breaking News' },
    { id: 'featured', label: 'Featured Carousel' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-4">
        <div>
          <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
            Platform Governance Console · Simulated Frontend State
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white mt-0.5">
            Super Admin Dashboard
          </h1>
        </div>
        <RoleBadge role="super_admin" />
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <AdminStatCard label="Total Users" value={users.length} />
        <AdminStatCard label="District Admins" value={districtAdmins.length} emphasis="green" />
        <AdminStatCard label="Total Articles" value={articles.length} />
        <AdminStatCard label="Pending Review" value={pendingTotal} emphasis="yellow" />
        <AdminStatCard label="Published" value={publishedArticles.length} emphasis="green" />
        <AdminStatCard label="Districts Covered" value={`${coveredDistrictCount}/35`} />
        <AdminStatCard
          label="Breaking News"
          value={breakingNews.isActive ? 'ACTIVE' : 'OFF'}
          emphasis={breakingNews.isActive ? 'yellow' : 'neutral'}
        />
      </div>

      {/* Tab strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#DCE2D9] dark:border-[#2B332C]" role="tablist" aria-label="Super Admin sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setSearchParams({ tab: t.id })}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-sm whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
              activeTab === t.id
                ? 'border-[#176B3A] dark:border-[#FACC15] text-[#104D2B] dark:text-[#FACC15] bg-[#EAF2EC] dark:bg-[#19281E]'
                : 'border-transparent text-[#556357] dark:text-[#A4B0A6] hover:text-[#104D2B] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
                Pending Moderation Queue
              </h2>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'articles' })}
                className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline cursor-pointer"
              >
                Manage all
              </button>
            </div>
            <div className="divide-y divide-[#E7ECE5] dark:divide-[#29312B]">
              {articles.filter((a) => a.status === 'pending').slice(0, 4).map((art) => (
                <div key={art.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{art.title}</p>
                    <p className="text-xs text-[#647366] dark:text-[#929F94]">
                      {getDistrictName(art.districtId)} · {art.authorName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => approveArticle(art.id)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectArticle(art.id, 'Declined during Super Admin review.')}
                      className="px-2.5 py-1 text-xs font-semibold rounded-sm bg-[#B91C1C] text-white cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
              {pendingTotal === 0 && (
                <p className="py-4 text-sm text-[#5B6B5E] dark:text-[#9CA89E]">
                  No pending submissions across Tamil Nadu districts.
                </p>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-5 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
              Active Governance Controls
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between p-3 rounded-sm bg-[#F7F9F5] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">Breaking News Banner</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {breakingNews.isActive ? 'Currently active across the platform' : 'Inactive (Breaking News nav disabled)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'breaking' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                >
                  Configure
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-sm bg-[#F7F9F5] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">District Admin Assignments</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {districtAdmins.length} active admins assigned with unique primary rules
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'assignments' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                >
                  Manage
                </button>
              </div>
              <div className="flex items-center justify-between p-3 rounded-sm bg-[#F7F9F5] dark:bg-[#202621]">
                <div>
                  <p className="font-semibold">Featured News & Top Stories</p>
                  <p className="text-xs text-[#5B6B5E] dark:text-[#9CA89E]">
                    {featuredArticles.length} featured · {topStoryArticles.length} top {topStoryArticles.length === 1 ? 'story' : 'stories'} (independent)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'articles' })}
                  className="px-3 py-1.5 text-xs font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                >
                  Manage
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <SearchBar
              value={userQuery}
              onChange={setUserQuery}
              placeholder="Search users by name or email…"
              className="flex-1"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
              aria-label="Filter by role"
              className="h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036]"
            >
              <option value="all">All roles</option>
              <option value="reader">Reader</option>
              <option value="volunteer_author">Volunteer Author</option>
              <option value="district_admin">District Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>

          <AdminTable headers={['Name', 'Email', 'Current Role', 'Change Role']}>
            {filteredUsers.map((u) => (
              <tr key={u.id} className="hover:bg-[#F7F9F5] dark:hover:bg-[#202621]">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#556357] dark:text-[#A4B0A6]">{u.email}</td>
                <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Change role for ${u.name}`}
                    value={u.role}
                    onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                    className="h-8 px-2 text-xs rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
                  >
                    <option value="reader">Reader</option>
                    <option value="volunteer_author">Volunteer Author</option>
                    <option value="district_admin">District Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </AdminTable>
        </div>
      )}

      {/* DISTRICT ASSIGNMENTS TAB */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAssignmentSave}
            className="lg:col-span-5 bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-5 space-y-4"
          >
            <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
              Assign District Admin
            </h2>
            <p className="text-xs text-[#556357] dark:text-[#A4B0A6] leading-relaxed">
              Rule enforced: Each district can have only <strong>one primary administrator</strong>. Duplicate primary assignments are blocked. Secondary admins have supervision-only access.
            </p>

            {assignmentError && (
              <div role="alert" className="p-3 rounded-sm bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
                {assignmentError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="assign-admin" className="block text-xs font-semibold">District Admin</label>
              <select
                id="assign-admin"
                value={selectedAdminId}
                onChange={(e) => handleAdminSelect(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              >
                {districtAdmins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name} ({admin.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="assign-primary" className="block text-xs font-semibold">Primary District (Approval Rights)</label>
              <select
                id="assign-primary"
                value={primaryDistrict}
                onChange={(e) => setPrimaryDistrict(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              >
                {OPERATIONAL_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="assign-secondary" className="block text-xs font-semibold">Secondary District (Optional · Supervision Only)</label>
              <select
                id="assign-secondary"
                value={secondaryDistrict}
                onChange={(e) => setSecondaryDistrict(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              >
                <option value="">None</option>
                {OPERATIONAL_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white text-sm font-semibold cursor-pointer"
            >
              Save Assignment
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
              Existing Assignments
            </h2>
            <AdminTable headers={['Admin', 'Primary District', 'Secondary District (Supervision)']}>
              {districtAdmins.map((admin) => (
                <tr key={admin.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{admin.name}</p>
                    <p className="text-xs font-mono text-[#647366] dark:text-[#929F94]">{admin.email}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#176B3A] dark:text-[#FACC15]">
                    {admin.primaryDistrictId ? getDistrictName(admin.primaryDistrictId) : 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 text-[#4F5D51] dark:text-[#B9C4BB]">
                    {admin.secondaryDistrictId ? getDistrictName(admin.secondaryDistrictId) : 'None'}
                  </td>
                </tr>
              ))}
            </AdminTable>
          </div>
        </div>
      )}

      {/* ARTICLE MANAGEMENT TAB */}
      {activeTab === 'articles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={artDistrictFilter}
              onChange={(e) => setArtDistrictFilter(e.target.value)}
              aria-label="Filter articles by district"
              className="h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036]"
            >
              <option value="all">All Districts + General</option>
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={artStatusFilter}
              onChange={(e) => setArtStatusFilter(e.target.value as ArticleStatus | 'all')}
              aria-label="Filter articles by status"
              className="h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#344036]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <AdminTable headers={['Article', 'District', 'Date', 'Status', 'Editorial Selection', 'Moderation']}>
            {filteredArticles.map((art: Article) => {
              const isPublished = art.status === 'approved';
              return (
                <tr key={art.id} className="hover:bg-[#F7F9F5] dark:hover:bg-[#202621]">
                  <td className="px-4 py-3 max-w-xs">
                    <Link to={`/article/${art.id}`} className="font-medium hover:text-[#176B3A] dark:hover:text-[#FACC15] line-clamp-2">
                      {art.title}
                    </Link>
                    <span className="text-[11px] text-[#647366] dark:text-[#929F94]">{art.authorName}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{getDistrictName(art.districtId)}</td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs tabular-nums">{formatShortDate(art.submittedAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><StatusBadge status={art.status} /></td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!isPublished}
                        onClick={() => toggleFeaturedArticle(art.id)}
                        aria-pressed={art.isFeatured}
                        title={
                          isPublished
                            ? art.isFeatured
                              ? 'Remove from Featured News carousel'
                              : 'Select for Featured News carousel'
                            : 'Only approved and published articles can be featured'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors ${
                          !isPublished
                            ? 'opacity-40 cursor-not-allowed border border-[#CFD8CE] dark:border-[#39423A]'
                            : art.isFeatured
                              ? 'bg-[#FACC15] text-[#111812] hover:bg-[#EAB308] cursor-pointer'
                              : 'border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#EFF4ED] dark:hover:bg-[#232A24] cursor-pointer'
                        }`}
                      >
                        <Star className={`h-3 w-3 ${art.isFeatured ? 'fill-current' : ''}`} />
                        Featured
                      </button>
                      <button
                        type="button"
                        disabled={!isPublished}
                        onClick={() => toggleTopStoryArticle(art.id)}
                        aria-pressed={art.isTopStory}
                        title={
                          isPublished
                            ? art.isTopStory
                              ? 'Remove from Top Stories'
                              : 'Select as Top Story'
                            : 'Only approved and published articles can be Top Stories'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm transition-colors ${
                          !isPublished
                            ? 'opacity-40 cursor-not-allowed border border-[#CFD8CE] dark:border-[#39423A]'
                            : art.isTopStory
                              ? 'bg-[#176B3A] text-white hover:bg-[#104D2B] dark:bg-[#1E7A44] cursor-pointer'
                              : 'border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#EFF4ED] dark:hover:bg-[#232A24] cursor-pointer'
                        }`}
                      >
                        <BookmarkCheck className="h-3 w-3" />
                        Top Story
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      {art.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => approveArticle(art.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm bg-[#176B3A] text-white cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {art.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => rejectArticle(art.id, 'Moderated by Super Admin.')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm bg-[#B91C1C] text-white cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </AdminTable>
        </div>
      )}

      {/* BREAKING NEWS MANAGEMENT TAB */}
      {activeTab === 'breaking' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 space-y-5 max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Radio className={`h-5 w-5 ${breakingNews.isActive ? 'text-[#DC2626]' : 'text-[#738275]'}`} />
                <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
                  Breaking News Controls
                </h2>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-bold rounded-sm border ${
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
                className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
                className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
                className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#DC2626] hover:bg-[#B91C1C] text-white cursor-pointer"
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
                className="px-4 py-2 text-sm font-semibold rounded-sm border border-[#CFD8CE] dark:border-[#39423A] hover:bg-[#F2F5F0] dark:hover:bg-[#232A24] cursor-pointer"
              >
                Deactivate Banner
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#556357] dark:text-[#A4B0A6]">
              Breaking News Banner Preview (updates immediately above across the header)
            </p>
            <div className="border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm overflow-hidden">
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
            <h2 className="font-serif text-xl font-bold text-[#104D2B] dark:text-white">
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer transition-colors ${
                      art.isFeatured
                        ? 'bg-[#FACC15] text-[#111812] hover:bg-[#EAB308]'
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer transition-colors ${
                      art.isTopStory
                        ? 'bg-[#176B3A] text-white hover:bg-[#104D2B]'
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
