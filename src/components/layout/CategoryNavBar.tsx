import { useLocation, useNavigate } from 'react-router-dom';
import { CATEGORY_NAV_ITEMS } from '../../styles/theme';
import { useApp } from '../../context/AppContext';

export function CategoryNavBar() {
  const { selectedCategory, setSelectedCategory } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  // Keep category navigation strictly on news browsing routes
  const isNewsRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/district/') ||
    location.pathname === '/general' ||
    location.pathname === '/trending' ||
    location.pathname === '/search' ||
    location.pathname === '/breaking' ||
    location.pathname === '/live' ||
    location.pathname.startsWith('/article/');

  if (!isNewsRoute) return null;

  const handleSelect = (category: string) => {
    setSelectedCategory(category);
    // If user is on an article detail or breaking news page, jump back to home feed filtered by that category
    if (
      location.pathname.startsWith('/article/') ||
      location.pathname === '/breaking' ||
      location.pathname === '/live'
    ) {
      navigate('/');
    }
  };

  return (
    <nav
      aria-label="News categories"
      className="bg-white dark:bg-[#171C18] border-b border-[#D8E0D6] dark:border-[#29322B]"
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORY_NAV_ITEMS.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => handleSelect(category)}
              aria-pressed={isActive}
              className={`relative px-3 py-2.5 text-xs sm:text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                isActive
                  ? 'font-bold text-[#104D2B] dark:text-[#FACC15] border-[#176B3A] dark:border-[#FACC15]'
                  : 'font-medium text-[#465548] dark:text-[#B9C4BB] border-transparent hover:text-[#104D2B] dark:hover:text-white'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
