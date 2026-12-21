import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../common/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { NotificationDropdown } from './NotificationDropdown';
import { ROLE_SHORT_LABELS } from '../../styles/theme';
import { formatKolkataDate } from '../../utils/newsLogic';

export function Header() {
  const { currentUser, breakingNews, toggleSidebar, sidebarOpen } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [now, setNow] = useState<Date>(() => new Date());
  const navigate = useNavigate();

  // Keep date automatically updated using Asia/Kolkata time zone
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const fullDate = formatKolkataDate(now, false);
  const compactDate = formatKolkataDate(now, true);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    setSearchOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
      isActive
        ? 'text-[#FACC15] border-[#FACC15]'
        : 'text-white/90 border-transparent hover:text-white hover:border-[#FACC15]/50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#176B3A] dark:bg-[#104D2B] text-white border-b border-[#104D2B] dark:border-[#1E3B28]">
      {/* Subtle edition date strip inspired by broadsheet mastheads */}
      <div className="bg-[#104D2B] dark:bg-[#0B361E] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 h-7 flex items-center justify-between gap-2 text-[11px] font-medium text-white/85">
          <span className="truncate text-white/75 tracking-wide">
            Tamil Nadu Volunteers
          </span>
          <time
            dateTime={now.toISOString()}
            className="whitespace-nowrap shrink-0 text-[#FACC15]/95 tabular-nums"
            title="Current date in Asia/Kolkata (IST)"
          >
            <span className="hidden sm:inline">{fullDate}</span>
            <span className="sm:hidden">{compactDate}</span>
          </time>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Menu trigger + Brand Logo & TNV News */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarOpen ? 'Close navigation sidebar' : 'Open navigation sidebar'}
            aria-expanded={sidebarOpen}
            className="inline-flex items-center justify-center h-9 w-9 rounded-md text-white/90 hover:text-[#FACC15] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="focus-visible:outline-2 focus-visible:outline-[#FACC15] rounded-sm">
            <BrandLogo size="sm" onDark />
          </Link>
        </div>

        {/* Center: Primary navigation categories (exact requested order) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1.5 xl:gap-4"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/trending" className={navLinkClass}>
            Trending
          </NavLink>
          <NavLink to="/district/chennai" className={navLinkClass}>
            District News
          </NavLink>
          <NavLink to="/general" className={navLinkClass}>
            General News
          </NavLink>
          {breakingNews.isActive ? (
            <NavLink to="/breaking" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-live-pulse" aria-hidden="true" />
                Breaking News
              </span>
            </NavLink>
          ) : (
            <span
              className="px-2.5 py-1.5 text-sm font-medium text-white/40 cursor-not-allowed whitespace-nowrap shrink-0 select-none"
              title="Breaking News is currently inactive until authorized by Super Admin"
              aria-disabled="true"
            >
              Breaking News
            </span>
          )}
        </nav>

        {/* Right: Search, Notification bell, Theme toggle, Login/Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Close search' : 'Search articles'}
            aria-expanded={searchOpen}
            className="inline-flex items-center justify-center h-9 w-9 rounded-md text-white/90 hover:text-[#FACC15] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            {searchOpen ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
          </button>

          <NotificationDropdown />
          <ThemeToggle onDark />

          {currentUser ? (
            <Link
              to={
                currentUser.role === 'super_admin'
                  ? '/superadmin'
                  : currentUser.role === 'district_admin'
                    ? '/admin'
                    : currentUser.role === 'volunteer_author'
                      ? '/author/submissions'
                      : '/profile'
              }
              title={`${currentUser.name} (${ROLE_SHORT_LABELS[currentUser.role]})`}
              className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-sm bg-[#104D2B] dark:bg-[#0B361E] hover:bg-[#0B361E] border border-[#FACC15]/40 transition-colors shrink-0"
            >
              <span
                className="h-7 w-7 rounded-sm flex items-center justify-center text-xs font-bold text-[#111812] bg-[#FACC15] shrink-0"
                aria-hidden="true"
              >
                {currentUser.avatarInitials}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-white whitespace-nowrap max-w-[110px] truncate">
                {currentUser.name.split(' ')[0]}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center px-3.5 py-1.5 text-sm font-semibold rounded-sm bg-[#FACC15] text-[#111812] hover:bg-[#EAB308] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </Link>
          )}
        </div>
      </div>

      {/* Expandable quick search bar */}
      {searchOpen && (
        <div className="bg-[#104D2B] dark:bg-[#0C2617] border-t border-white/10 px-4 py-2.5">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto flex items-center gap-2"
          >
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Tamil Nadu districts, stories, or volunteer authors…"
              aria-label="Quick search"
              className="flex-1 h-9 px-3 text-sm rounded-sm bg-white dark:bg-[#1A1E1B] text-[#141A15] dark:text-[#EEF2EC] placeholder:text-[#6B7A6E] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            <button
              type="submit"
              className="h-9 px-4 text-sm font-semibold rounded-sm bg-[#FACC15] text-[#111812] hover:bg-[#EAB308] whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
