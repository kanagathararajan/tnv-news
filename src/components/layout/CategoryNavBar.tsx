import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORY_NAV_ITEMS } from '../../styles/theme';
import { useApp } from '../../context/AppContext';

export function CategoryNavBar() {
  const { selectedCategory, setSelectedCategory } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const isFilterableRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/district/') ||
    location.pathname === '/general' ||
    location.pathname === '/trending' ||
    location.pathname === '/search';

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollState);
      observer.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      observer?.disconnect();
    };
  }, [updateScrollState]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -240 : 240,
      behavior: 'smooth',
    });
  };

  const handleSelect = (category: string) => {
    setSelectedCategory(category);
    if (!isFilterableRoute) {
      navigate('/');
    }
  };

  return (
    <nav
      aria-label="News categories"
      className="bg-[#063F22] dark:bg-[#052F1A] border-t border-white/15"
    >
      <div className="max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-6 flex items-center min-w-0">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label="Scroll categories left"
            className="hidden sm:inline-flex shrink-0 items-center justify-center h-7 w-7 mr-1 rounded-sm text-white/85 hover:text-[#FACC15] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        <div
          ref={scrollRef}
          className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex items-center gap-1 lg:gap-1.5 mx-auto">
            {CATEGORY_NAV_ITEMS.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleSelect(category)}
                  aria-pressed={isActive}
                  className={`px-2.5 sm:px-3 py-2 text-xs sm:text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'font-semibold text-[#FACC15] border-[#FACC15]'
                      : 'font-medium text-white/90 border-transparent hover:text-white hover:border-[#FACC15]/60'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label="Scroll categories right"
            className="hidden sm:inline-flex shrink-0 items-center justify-center h-7 w-7 ml-1 rounded-sm text-white/85 hover:text-[#FACC15] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </nav>
  );
}
