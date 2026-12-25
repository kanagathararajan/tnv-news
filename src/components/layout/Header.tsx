import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Home, Menu, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../common/BrandLogo';
import { ThemeToggle } from '../common/ThemeToggle';
import { NotificationDropdown } from './NotificationDropdown';
import { ProfileAvatarMenu } from './ProfileAvatarMenu';
import {
  ALL_NEWS_CATEGORY,
  HEADER_MORE_CATEGORIES,
  HEADER_PRIMARY_CATEGORIES,
} from '../../styles/theme';

export function Header() {
  const {
    toggleSidebar,
    sidebarOpen,
    selectedCategory,
    setSelectedCategory,
  } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState('');
  const moreRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!moreOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [moreOpen]);

  const isFilterableRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/district/') ||
    location.pathname === '/general' ||
    location.pathname === '/search';

  const handleCategorySelect = (categoryValue: string) => {
    setSelectedCategory(categoryValue);
    setMoreOpen(false);
    if (!isFilterableRoute) {
      navigate('/');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    setSearchOpen(false);
  };

  const isMoreActive = HEADER_MORE_CATEGORIES.some(
    (item) => item.value === selectedCategory,
  );

  return (
    <header className="sticky top-0 z-40 bg-[#064B2F] dark:bg-[#003D26] text-white border-b border-[#003D26] dark:border-white/10">
      <div className="max-w-[1480px] mx-auto px-2 sm:px-4 lg:px-6 h-16 flex items-center justify-between gap-1 sm:gap-2 lg:gap-4">
        {/* Left: Hamburger + Original TNV Logo & Branding */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarOpen ? 'Close navigation sidebar' : 'Open navigation sidebar'}
            aria-expanded={sidebarOpen}
            className="inline-flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-[4px] text-white/95 hover:text-[#F5C400] hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <Link
            to="/"
            onClick={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C400] rounded-sm shrink-0"
          >
            <BrandLogo size="sm" showMotto hideMottoOnMobile onDark />
          </Link>
        </div>

        {/* Center: Home icon + clean editorial category navigation */}
        <nav
          aria-label="News categories"
          className="hidden xl:flex items-center justify-center gap-1 2xl:gap-2 min-w-0 flex-1 h-full"
        >
          <Link
            to="/"
            onClick={() => {
              setSelectedCategory(ALL_NEWS_CATEGORY);
              setMoreOpen(false);
            }}
            aria-label="Home"
            title="Home"
            aria-current={
              location.pathname === '/' && selectedCategory === ALL_NEWS_CATEGORY
                ? 'page'
                : undefined
            }
            className={`h-full px-2 xl:px-2.5 inline-flex items-center justify-center shrink-0 transition-colors border-b-[3px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F5C400] ${
              location.pathname === '/' && selectedCategory === ALL_NEWS_CATEGORY
                ? 'text-[#F5C400] border-[#F5C400]'
                : 'text-white/90 border-transparent hover:text-[#F5C400] hover:border-white/35'
            }`}
          >
            <Home className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
          </Link>

          <span className="h-4 w-px bg-white/20 shrink-0 mr-0.5" aria-hidden="true" />

          {HEADER_PRIMARY_CATEGORIES.map((item) => {
            const isActive = selectedCategory === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleCategorySelect(item.value)}
                aria-pressed={isActive}
                className={`h-full px-2 xl:px-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-[3px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F5C400] ${
                  isActive
                    ? 'text-[#F5C400] border-[#F5C400] font-semibold'
                    : 'text-white/90 border-transparent hover:text-[#F5C400] hover:border-white/35'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {/* More categories dropdown */}
          <div className="relative h-full flex items-center shrink-0" ref={moreRef}>
            <button
              ref={moreBtnRef}
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`h-full inline-flex items-center gap-1 px-2 xl:px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer border-b-[3px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F5C400] ${
                isMoreActive || moreOpen
                  ? 'text-[#F5C400] border-[#F5C400] font-semibold'
                  : 'text-white/90 border-transparent hover:text-[#F5C400] hover:border-white/35'
              }`}
            >
              <span>More</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${moreOpen ? 'rotate-180' : ''}`}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                aria-label="More news categories"
                className="absolute right-0 top-[calc(100%-1px)] w-56 rounded-b-[6px] bg-white dark:bg-[#171D19] border border-[#DDD7CA] dark:border-[#2B352E] shadow-[0_8px_24px_rgba(0,0,0,0.12)] py-1.5 z-50 text-[#1A241E] dark:text-[#EEF2EC]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleCategorySelect(ALL_NEWS_CATEGORY)}
                  className={`w-full text-left px-4 py-2 text-[13.5px] transition-colors cursor-pointer focus-visible:bg-[#F5F2EA] focus-visible:outline-none ${
                    selectedCategory === ALL_NEWS_CATEGORY
                      ? 'bg-[#EEF4F0] dark:bg-[#1B3325] text-[#064B2F] dark:text-[#F5C400] font-semibold'
                      : 'hover:bg-[#F5F2EA] dark:hover:bg-[#212A24]'
                  }`}
                >
                  All News
                </button>
                <div className="my-1 border-t border-[#E8E3D8] dark:border-[#28312A]" />
                {HEADER_MORE_CATEGORIES.map((item) => {
                  const active = selectedCategory === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="menuitem"
                      onClick={() => handleCategorySelect(item.value)}
                      className={`w-full text-left px-4 py-2 text-[13.5px] transition-colors cursor-pointer focus-visible:bg-[#F5F2EA] focus-visible:outline-none ${
                        active
                          ? 'bg-[#EEF4F0] dark:bg-[#1B3325] text-[#064B2F] dark:text-[#F5C400] font-semibold'
                          : 'hover:bg-[#F5F2EA] dark:hover:bg-[#212A24]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Search, Notification Bell, Theme Toggle, Circular Profile Avatar / Login */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 xl:pl-3 xl:border-l xl:border-white/20">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? 'Close search' : 'Search articles'}
            aria-expanded={searchOpen}
            className="inline-flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-full text-white/95 hover:text-[#F5C400] hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C400]"
          >
            {searchOpen ? (
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
            ) : (
              <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <NotificationDropdown />
          <ThemeToggle onDark />
          <ProfileAvatarMenu />
        </div>
      </div>

      {/* Expandable quick search bar */}
      {searchOpen && (
        <div className="bg-[#003D26] border-t border-white/12 px-4 py-2.5">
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
              className="flex-1 h-10 px-3.5 text-sm rounded-[4px] bg-white dark:bg-[#171D19] text-[#141A15] dark:text-[#EEF2EC] placeholder:text-[#626B64] focus:outline-none focus:ring-2 focus:ring-[#F5C400]"
            />
            <button
              type="submit"
              className="h-10 px-4 text-sm font-semibold rounded-[4px] bg-[#F5C400] text-[#003D26] hover:bg-[#E0B300] whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
