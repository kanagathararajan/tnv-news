import { useLocation, useNavigate } from 'react-router-dom';
import { Tag } from 'lucide-react';
import { CATEGORY_NAV_ITEMS } from '../../styles/theme';
import { useApp } from '../../context/AppContext';

interface CategoryDropdownProps {
  onSelect?: () => void;
}

export function CategoryDropdown({ onSelect }: CategoryDropdownProps) {
  const { selectedCategory, setSelectedCategory } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const isFilterableRoute =
    location.pathname === '/' ||
    location.pathname.startsWith('/district/') ||
    location.pathname === '/general' ||
    location.pathname === '/trending' ||
    location.pathname === '/search';

  const handleChange = (category: string) => {
    setSelectedCategory(category);
    if (!isFilterableRoute) {
      navigate('/');
    }
    onSelect?.();
  };

  return (
    <div className="space-y-1.5">
      <label
        htmlFor="sidebar-category-select"
        className="flex items-center gap-1.5 text-xs font-semibold text-[#104D2B] dark:text-[#FACC15] tracking-wide"
      >
        <Tag className="h-3.5 w-3.5" />
        Categories
      </label>
      <select
        id="sidebar-category-select"
        aria-label="Select news category"
        value={selectedCategory}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full h-9 px-2.5 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#C6D1C4] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15] cursor-pointer"
      >
        {CATEGORY_NAV_ITEMS.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    </div>
  );
}
