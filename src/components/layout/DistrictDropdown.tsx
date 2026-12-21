import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { GENERAL_DISTRICT, OPERATIONAL_DISTRICTS } from '../../mock/districts';

interface DistrictDropdownProps {
  onSelect?: () => void;
  compact?: boolean;
}

export function DistrictDropdown({ onSelect, compact = false }: DistrictDropdownProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const currentSlug = location.pathname.startsWith('/district/')
    ? location.pathname.replace('/district/', '').split('/')[0]
    : location.pathname === '/general'
      ? GENERAL_DISTRICT.slug
      : '';

  const handleChange = (value: string) => {
    if (!value) return;
    if (value === GENERAL_DISTRICT.slug) {
      navigate('/general');
    } else {
      navigate(`/district/${value}`);
    }
    onSelect?.();
  };

  return (
    <div className={compact ? '' : 'space-y-1.5'}>
      {!compact && (
        <label
          htmlFor="sidebar-district-select"
          className="flex items-center gap-1.5 text-xs font-semibold text-[#104D2B] dark:text-[#FACC15] tracking-wide"
        >
          <MapPin className="h-3.5 w-3.5" />
          Browse District (35 + General)
        </label>
      )}
      <select
        id="sidebar-district-select"
        aria-label="Select Tamil Nadu district"
        value={currentSlug}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full h-9 px-2.5 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#C6D1C4] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15] cursor-pointer"
      >
        <option value="" disabled>
          Choose a district…
        </option>
        <option value={GENERAL_DISTRICT.slug}>
          General Tamil Nadu News
        </option>
        <optgroup label="35 Operational Districts">
          {OPERATIONAL_DISTRICTS.map((district) => (
            <option key={district.id} value={district.slug}>
              {district.name}
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
