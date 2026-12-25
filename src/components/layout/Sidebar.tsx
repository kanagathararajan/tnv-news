import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Bookmark,
  CheckSquare,
  FilePenLine,
  Files,
  Flag,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { canAdminViewReport } from '../../utils/reportLogic';
import { DistrictDropdown } from './DistrictDropdown';
import { getDistrictName } from '../../mock/districts';
import {
  ALL_NEWS_CATEGORY,
  HEADER_MORE_CATEGORIES,
  HEADER_PRIMARY_CATEGORIES,
} from '../../styles/theme';
import { canUserWriteArticles, formatKolkataDate, getUserAssignedDistrictIds } from '../../utils/newsLogic';

export function Sidebar() {
  const {
    currentUser,
    sidebarOpen,
    setSidebarOpen,
    logout,
    unreadNotificationCount,
    articles,
    reports,
    selectedCategory,
    setSelectedCategory,
  } = useApp();
  const location = useLocation();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const mobileMenuDate = formatKolkataDate(now, false);

  const closeOnMobile = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const getMainItemClass = (active: boolean) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-[4px] text-[14px] border-l-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
      active
        ? 'border-[#064B2F] dark:border-[#F5C400] bg-[#EAF1EC] dark:bg-[#193022] text-[#064B2F] dark:text-[#F5C400] font-semibold'
        : 'border-transparent text-[#243027] dark:text-[#DCE4DD] hover:bg-[#EFECE3] dark:hover:bg-[#1E2620] font-medium'
    }`;

  const getRoleLinkClass = (active: boolean) =>
    `flex items-center gap-2.5 px-3 py-2 text-[13px] rounded-[4px] transition-colors ${
      active
        ? 'bg-[#EAF1EC] dark:bg-[#193022] text-[#064B2F] dark:text-[#F5C400] font-semibold'
        : 'text-[#314034] dark:text-[#CFD8D0] hover:bg-[#EFECE3] dark:hover:bg-[#1E2620] font-medium'
    }`;

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');
  const currentView = searchParams.get('view') ?? 'dashboard';
  const currentStatus = searchParams.get('status');
  const isAdminPath = location.pathname === '/admin';
  const isSuperPath = location.pathname === '/superadmin';
  const isAuthorSubPath = location.pathname === '/author/submissions';
  const isAuthorSubmitPath = location.pathname === '/author/submit';

  const canWrite = canUserWriteArticles(currentUser);
  const isDistrictAdmin = currentUser?.role === 'district_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const adminAssignedIds = isDistrictAdmin
    ? new Set(getUserAssignedDistrictIds(currentUser))
    : new Set<string>();

  const newReaderReportsCount = isDistrictAdmin
    ? reports.filter(
        (r) => r.status === 'new' && canAdminViewReport(currentUser, r),
      ).length
    : 0;

  const superUrgentReportsCount = isSuperAdmin
    ? reports.filter((r) => r.status === 'new' || r.status === 'escalated').length
    : 0;

  const pendingReviewsCount = isDistrictAdmin
    ? articles.filter(
        (a) => a.status === 'pending' && adminAssignedIds.has(a.districtId),
      ).length
    : 0;

  const myDraftCount =
    currentUser && canWrite
      ? articles.filter((a) => a.authorId === currentUser.id && a.status === 'draft').length
      : 0;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FBF9F4] dark:bg-[#141A16] border-r border-[#DFDACE] dark:border-[#263028] w-[236px]">
      {/* Mobile drawer header */}
      <div className="px-4 py-3.5 border-b border-[#E3DDD0] dark:border-[#28312A] lg:hidden">
        <div className="flex items-center justify-between">
          <span className="font-serif font-bold text-lg text-[#064B2F] dark:text-[#F5C400] whitespace-nowrap">
            TNV News
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-[4px] text-[#3C4A3F] dark:text-[#C5CFC7] hover:bg-[#EFECE3] dark:hover:bg-[#222923] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <time
          dateTime={now.toISOString()}
          className="block mt-1 text-[11px] font-medium text-[#626B64] dark:text-[#98A69B] tabular-nums"
          title="Current date in Asia/Kolkata (IST)"
        >
          {mobileMenuDate}
        </time>
      </div>

      {/* Scrollable navigation area */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {/* Main Navigation Items */}
        <div className="space-y-0.5">
          <NavLink
            to="/"
            end
            onClick={() => {
              setSelectedCategory(ALL_NEWS_CATEGORY);
              closeOnMobile();
            }}
            className={({ isActive }) =>
              getMainItemClass(isActive && selectedCategory === ALL_NEWS_CATEGORY)
            }
          >
            <Home className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/trending"
            onClick={closeOnMobile}
            className={({ isActive }) => getMainItemClass(isActive)}
          >
            <TrendingUp className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Trending</span>
          </NavLink>

          <NavLink
            to="/saved"
            onClick={closeOnMobile}
            className={({ isActive }) => getMainItemClass(isActive)}
          >
            <Bookmark className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Saved Articles</span>
          </NavLink>

          <NavLink
            to="/notifications"
            onClick={closeOnMobile}
            className={({ isActive }) => getMainItemClass(isActive)}
          >
            <Bell className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1">Notifications</span>
            {currentUser && unreadNotificationCount > 0 && (
              <span
                className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#B91C1C] text-white text-[10.5px] font-bold flex items-center justify-center leading-none tabular-nums"
                aria-label={`${unreadNotificationCount} unread notifications`}
              >
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </NavLink>
        </div>

        {/* Subtle separator */}
        <div className="pt-3 mt-3 border-t border-[#E3DDD0] dark:border-[#28312A]">
          <DistrictDropdown onSelect={closeOnMobile} />
        </div>

        {/* Mobile & compact-laptop category links */}
        <div className="pt-3 mt-3 border-t border-[#E3DDD0] dark:border-[#28312A] xl:hidden">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#8E9B90]">
            Categories
          </p>
          <div className="space-y-0.5">
            {[...HEADER_PRIMARY_CATEGORIES, ...HEADER_MORE_CATEGORIES].map((cat) => (
              <Link
                key={cat.value}
                to="/"
                onClick={() => {
                  setSelectedCategory(cat.value);
                  closeOnMobile();
                }}
                className={getRoleLinkClass(selectedCategory === cat.value)}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Authenticated Role Workspaces */}
        {canWrite && (
          <div className="pt-3 mt-3 border-t border-[#E3DDD0] dark:border-[#28312A] space-y-0.5">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
              Author Desk
            </p>
            <Link
              to="/author/submissions"
              onClick={closeOnMobile}
              aria-current={isAuthorSubPath && currentView !== 'articles' ? 'page' : undefined}
              className={getRoleLinkClass(isAuthorSubPath && currentView !== 'articles')}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              to="/author/submissions?view=articles"
              onClick={closeOnMobile}
              aria-current={isAuthorSubPath && currentView === 'articles' && currentStatus !== 'draft' ? 'page' : undefined}
              className={getRoleLinkClass(isAuthorSubPath && currentView === 'articles' && currentStatus !== 'draft')}
            >
              <Files className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              My Articles
            </Link>
            <Link
              to="/author/submit"
              onClick={closeOnMobile}
              aria-current={isAuthorSubmitPath ? 'page' : undefined}
              className={getRoleLinkClass(isAuthorSubmitPath)}
            >
              <FilePenLine className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Write Article
            </Link>
            <Link
              to="/author/submissions?view=articles&status=draft"
              onClick={closeOnMobile}
              aria-current={isAuthorSubPath && currentView === 'articles' && currentStatus === 'draft' ? 'page' : undefined}
              className={getRoleLinkClass(isAuthorSubPath && currentView === 'articles' && currentStatus === 'draft')}
            >
              <Files className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">Drafts</span>
              {myDraftCount > 0 && (
                <span
                  className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#E5E2D9] dark:bg-[#2B332D] text-[#243027] dark:text-[#DCE4DD] text-[10.5px] font-bold flex items-center justify-center leading-none tabular-nums"
                  aria-label={`${myDraftCount} saved drafts`}
                >
                  {myDraftCount}
                </span>
              )}
            </Link>
          </div>
        )}

        {isDistrictAdmin && (
          <div className="pt-3 mt-3 border-t border-[#E3DDD0] dark:border-[#28312A] space-y-0.5">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
              District Admin
            </p>
            <Link
              to="/admin"
              onClick={closeOnMobile}
              aria-current={isAdminPath && currentView === 'dashboard' ? 'page' : undefined}
              className={getRoleLinkClass(isAdminPath && currentView === 'dashboard')}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              to="/admin?view=my-articles"
              onClick={closeOnMobile}
              aria-current={isAdminPath && currentView === 'my-articles' ? 'page' : undefined}
              className={getRoleLinkClass(isAdminPath && currentView === 'my-articles')}
            >
              <Files className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Approved Articles
            </Link>
            <Link
              to="/admin?view=reviews"
              onClick={closeOnMobile}
              aria-current={isAdminPath && currentView === 'reviews' ? 'page' : undefined}
              className={getRoleLinkClass(isAdminPath && currentView === 'reviews')}
            >
              <CheckSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">Review & Approvals</span>
              {pendingReviewsCount > 0 && (
                <span
                  className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#F5C400] text-[#003D26] text-[10.5px] font-bold flex items-center justify-center leading-none tabular-nums"
                  aria-label={`${pendingReviewsCount} articles pending review`}
                >
                  {pendingReviewsCount > 9 ? '9+' : pendingReviewsCount}
                </span>
              )}
            </Link>
            <Link
              to="/admin?view=reports"
              onClick={closeOnMobile}
              aria-current={isAdminPath && currentView === 'reports' ? 'page' : undefined}
              className={getRoleLinkClass(isAdminPath && currentView === 'reports')}
            >
              <Flag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">Reports</span>
              {newReaderReportsCount > 0 && (
                <span
                  className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#B91C1C] text-white text-[10.5px] font-bold flex items-center justify-center leading-none tabular-nums"
                  aria-label={`${newReaderReportsCount} new reader reports`}
                >
                  {newReaderReportsCount > 9 ? '9+' : newReaderReportsCount}
                </span>
              )}
            </Link>
            <Link
              to="/admin?view=contributors"
              onClick={closeOnMobile}
              aria-current={isAdminPath && currentView === 'contributors' ? 'page' : undefined}
              className={getRoleLinkClass(isAdminPath && currentView === 'contributors')}
            >
              <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Author Contributions
            </Link>
          </div>
        )}

        {isSuperAdmin && (
          <div className="pt-3 mt-3 border-t border-[#E3DDD0] dark:border-[#28312A] space-y-0.5">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
              Super Admin
            </p>
            <Link
              to="/superadmin"
              onClick={closeOnMobile}
              aria-current={isSuperPath && (!currentTab || currentTab === 'overview') ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && (!currentTab || currentTab === 'overview'))}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              to="/superadmin?tab=users"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'users' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'users')}
            >
              <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              User Management
            </Link>
            <Link
              to="/superadmin?tab=assignments"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'assignments' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'assignments')}
            >
              <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              District Management
            </Link>
            <Link
              to="/superadmin?tab=articles"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'articles' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'articles')}
            >
              <Files className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Article Management
            </Link>
            <Link
              to="/superadmin?tab=reports"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'reports' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'reports')}
            >
              <Flag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">Reports</span>
              {superUrgentReportsCount > 0 && (
                <span
                  className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#B91C1C] text-white text-[10.5px] font-bold flex items-center justify-center leading-none tabular-nums"
                  aria-label={`${superUrgentReportsCount} new or escalated reader reports`}
                >
                  {superUrgentReportsCount > 9 ? '9+' : superUrgentReportsCount}
                </span>
              )}
            </Link>
            <Link
              to="/superadmin?tab=breaking"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'breaking' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'breaking')}
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Breaking News
            </Link>
            <Link
              to="/superadmin?tab=featured"
              onClick={closeOnMobile}
              aria-current={isSuperPath && currentTab === 'featured' ? 'page' : undefined}
              className={getRoleLinkClass(isSuperPath && currentTab === 'featured')}
            >
              <Star className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Featured & Top
            </Link>
          </div>
        )}
      </nav>

      {/* Footer Logout action when signed in */}
      {currentUser && (
        <div className="p-3 border-t border-[#E3DDD0] dark:border-[#28312A]">
          <button
            type="button"
            onClick={() => {
              logout();
              closeOnMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-[4px] text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#311A1A] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            Logout
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`relative z-20 hidden lg:block shrink-0 transition-all duration-200 ${
          sidebarOpen ? 'w-[236px]' : 'w-0 overflow-hidden'
        }`}
        aria-label="Sidebar navigation"
      >
        <div className="sticky top-[65px] h-[calc(100vh-65px)]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 cursor-pointer"
          />
          <div className="relative z-10 h-full shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
