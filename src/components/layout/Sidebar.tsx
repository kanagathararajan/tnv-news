import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Bookmark,
  Bell,
  FilePlus2,
  Files,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Newspaper,
  Radio,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCircle2,
  Users,
  X,
  Star,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DistrictDropdown } from './DistrictDropdown';
import { RoleBadge } from '../common/StatusBadge';
import { getDistrictName } from '../../mock/districts';
import { PLATFORM_CONFIG } from '../../styles/theme';

export function Sidebar() {
  const {
    currentUser,
    sidebarOpen,
    setSidebarOpen,
    logout,
    breakingNews,
    userBookmarks,
    unreadNotificationCount,
  } = useApp();
  const location = useLocation();

  const closeOnMobile = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const getLinkClass = (active: boolean) =>
    `flex items-center gap-2.5 px-3 py-2 text-sm rounded-sm transition-colors ${
      active
        ? 'bg-[#E5F2E9] dark:bg-[#193524] text-[#104D2B] dark:text-[#FACC15] font-semibold'
        : 'text-[#2D3B30] dark:text-[#CFD8D0] hover:bg-[#EFF3ED] dark:hover:bg-[#222923] font-medium'
    }`;

  const linkClass = ({ isActive }: { isActive: boolean }) => getLinkClass(isActive);

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');
  const currentStatus = searchParams.get('status');
  const isAdminPath = location.pathname === '/admin';
  const isSuperPath = location.pathname === '/superadmin';

  const canAuthor =
    currentUser &&
    (currentUser.role === 'volunteer_author' ||
      currentUser.role === 'district_admin' ||
      currentUser.role === 'super_admin' ||
      (PLATFORM_CONFIG.allowReadersToSubmitArticles && currentUser.role === 'reader'));

  const isDistrictAdmin = currentUser?.role === 'district_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#161A17] border-r border-[#DCE2D9] dark:border-[#29312B] w-[272px]">
      {/* Mobile close bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E3E8E1] dark:border-[#28302A] lg:hidden">
        <span className="font-serif font-bold text-[#104D2B] dark:text-[#FACC15] whitespace-nowrap">
          TNV News
        </span>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu drawer"
          className="p-1 text-[#4A574C] dark:text-[#C5CFC7] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* User profile block */}
      <div className="p-4 border-b border-[#E3E8E1] dark:border-[#28302A]">
        {currentUser ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <div
                className="h-11 w-11 rounded-sm flex items-center justify-center text-sm font-bold text-white shrink-0 border border-[#FACC15]/50"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#141A15] dark:text-white truncate">
                  {currentUser.name}
                </p>
                <p className="text-xs text-[#556357] dark:text-[#9FAEA1] truncate">
                  {currentUser.email}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <RoleBadge role={currentUser.role} />
              <span className="text-[11px] text-[#6A786C] dark:text-[#8E9B90]">
                Demo account
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-sm bg-[#EEF2EC] dark:bg-[#232A24] flex items-center justify-center text-[#176B3A] dark:text-[#FACC15]">
                <UserCircle2 className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#141A15] dark:text-white">
                  Visitor Edition
                </p>
                <p className="text-xs text-[#5A675C] dark:text-[#9AA89C]">
                  Browsing public news
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                onClick={closeOnMobile}
                className="flex-1 text-center py-1.5 text-xs font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={closeOnMobile}
                className="flex-1 text-center py-1.5 text-xs font-semibold rounded-sm border border-[#C6D1C4] dark:border-[#39423A] text-[#104D2B] dark:text-[#FACC15] hover:bg-[#F2F6F0] dark:hover:bg-[#232A24]"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable navigation area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* District selector */}
        <div className="px-1">
          <DistrictDropdown onSelect={closeOnMobile} />
        </div>

        {/* Main public links (helpful especially on tablet/mobile) */}
        <div className="space-y-0.5 lg:hidden">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#647366] dark:text-[#8E9B90]">
            Editions
          </p>
          <NavLink to="/" end onClick={closeOnMobile} className={linkClass}>
            <Home className="h-4 w-4 shrink-0" />
            Home
          </NavLink>
          <NavLink to="/trending" onClick={closeOnMobile} className={linkClass}>
            <TrendingUp className="h-4 w-4 shrink-0" />
            Trending
          </NavLink>
          <NavLink to="/district/chennai" onClick={closeOnMobile} className={linkClass}>
            <MapPin className="h-4 w-4 shrink-0" />
            District News
          </NavLink>
          <NavLink to="/general" onClick={closeOnMobile} className={linkClass}>
            <Newspaper className="h-4 w-4 shrink-0" />
            General News
          </NavLink>
          {breakingNews.isActive ? (
            <NavLink to="/breaking" onClick={closeOnMobile} className={linkClass}>
              <Radio className="h-4 w-4 shrink-0 text-[#DC2626]" />
              Breaking News
            </NavLink>
          ) : (
            <span className="flex items-center gap-2.5 px-3 py-2 text-sm text-[#8E9B90] cursor-not-allowed">
              <Radio className="h-4 w-4 shrink-0" />
              Breaking News (Inactive)
            </span>
          )}
        </div>

        {/* Reader personal tools */}
        <div className="space-y-0.5">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#647366] dark:text-[#8E9B90]">
            My Reading
          </p>
          <NavLink to="/saved" onClick={closeOnMobile} className={linkClass}>
            <Bookmark className="h-4 w-4 shrink-0" />
            <span className="flex-1">Saved Articles</span>
            {currentUser && userBookmarks.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-[#176B3A] dark:text-[#FACC15]">
                {userBookmarks.length}
              </span>
            )}
          </NavLink>
          <NavLink to="/notifications" onClick={closeOnMobile} className={linkClass}>
            <Bell className="h-4 w-4 shrink-0" />
            <span className="flex-1">Notifications</span>
            {currentUser && unreadNotificationCount > 0 && (
              <span className="text-xs font-mono tabular-nums font-semibold text-[#176B3A] dark:text-[#FACC15]">
                {unreadNotificationCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/profile" onClick={closeOnMobile} className={linkClass}>
            <Settings className="h-4 w-4 shrink-0" />
            Profile Settings
          </NavLink>
        </div>

        {/* Volunteer Author tools */}
        {canAuthor && (
          <div className="space-y-0.5 pt-2 border-t border-[#E6ECE3] dark:border-[#28302A]">
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#647366] dark:text-[#8E9B90]">
              Contributor Desk
            </p>
            <NavLink to="/author/submit" onClick={closeOnMobile} className={linkClass}>
              <FilePlus2 className="h-4 w-4 shrink-0" />
              Submit Article
            </NavLink>
            <NavLink to="/author/submissions" onClick={closeOnMobile} className={linkClass}>
              <Files className="h-4 w-4 shrink-0" />
              My Submissions
            </NavLink>
          </div>
        )}

        {/* District Admin tools */}
        {isDistrictAdmin && (
          <div className="space-y-0.5 pt-2 border-t border-[#E6ECE3] dark:border-[#28302A]">
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#176B3A] dark:text-[#FACC15]">
              District Moderation
            </p>
            <Link
              to="/admin"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && !currentTab && !currentStatus)}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              Admin Dashboard
            </Link>
            <Link
              to="/admin?tab=primary"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && currentTab === 'primary' && !currentStatus)}
            >
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Primary: {currentUser.primaryDistrictId ? getDistrictName(currentUser.primaryDistrictId) : 'None'}
              </span>
            </Link>
            <Link
              to="/admin?tab=secondary"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && currentTab === 'secondary')}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Secondary: {currentUser.secondaryDistrictId ? getDistrictName(currentUser.secondaryDistrictId) : 'None'}
              </span>
            </Link>
            <Link
              to="/admin?tab=primary&status=pending"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && currentStatus === 'pending')}
            >
              <Clock className="h-4 w-4 shrink-0" />
              Pending Articles
            </Link>
            <Link
              to="/admin?tab=primary&status=approved"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && currentStatus === 'approved')}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Approved Articles
            </Link>
            <Link
              to="/admin?tab=primary&status=rejected"
              onClick={closeOnMobile}
              className={getLinkClass(isAdminPath && currentStatus === 'rejected')}
            >
              <XCircle className="h-4 w-4 shrink-0" />
              Rejected Articles
            </Link>
          </div>
        )}

        {/* Super Admin tools */}
        {isSuperAdmin && (
          <div className="space-y-0.5 pt-2 border-t border-[#E6ECE3] dark:border-[#28302A]">
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#176B3A] dark:text-[#FACC15]">
              Super Admin
            </p>
            <Link
              to="/superadmin"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && (!currentTab || currentTab === 'overview'))}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              Super Admin Dashboard
            </Link>
            <Link
              to="/superadmin?tab=users"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && currentTab === 'users')}
            >
              <Users className="h-4 w-4 shrink-0" />
              User Management
            </Link>
            <Link
              to="/superadmin?tab=assignments"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && currentTab === 'assignments')}
            >
              <MapPin className="h-4 w-4 shrink-0" />
              District Assignments
            </Link>
            <Link
              to="/superadmin?tab=articles"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && currentTab === 'articles')}
            >
              <Files className="h-4 w-4 shrink-0" />
              Article Management
            </Link>
            <Link
              to="/superadmin?tab=breaking"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && currentTab === 'breaking')}
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              Breaking News Management
            </Link>
            <Link
              to="/superadmin?tab=featured"
              onClick={closeOnMobile}
              className={getLinkClass(isSuperPath && currentTab === 'featured')}
            >
              <Star className="h-4 w-4 shrink-0" />
              Featured News Management
            </Link>
          </div>
        )}
      </div>

      {/* Footer Logout action */}
      {currentUser && (
        <div className="p-3 border-t border-[#E3E8E1] dark:border-[#28302A]">
          <button
            type="button"
            onClick={() => {
              logout();
              closeOnMobile();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold rounded-sm text-[#8A1C1C] dark:text-[#FCA5A5] hover:bg-[#FDECEC] dark:hover:bg-[#341A1A] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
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
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          sidebarOpen ? 'w-[272px]' : 'w-0 overflow-hidden'
        }`}
        aria-label="Sidebar navigation"
      >
        <div className="sticky top-[92px] h-[calc(100vh-92px)]">{sidebarContent}</div>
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
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
