import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, MapPin } from 'lucide-react';
import { OPERATIONAL_DISTRICTS } from '../../mock/districts';
import { DistrictMapOutline } from '../common/DistrictMapOutline';

interface DistrictDropdownProps {
  onSelect?: () => void;
}

export function DistrictDropdown({ onSelect }: DistrictDropdownProps) {
  const location = useLocation();
  const isDistrictRoute = location.pathname.startsWith('/district/');
  const [expanded, setExpanded] = useState<boolean>(isDistrictRoute);

  const currentSlug = isDistrictRoute
    ? location.pathname.replace('/district/', '').split('/')[0]
    : '';

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls="sidebar-districts-list"
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[4px] text-[14px] font-medium border-l-[3px] transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
          isDistrictRoute || expanded
            ? 'border-[#064B2F] dark:border-[#F5C400] bg-[#EAF1EC] dark:bg-[#193022] text-[#064B2F] dark:text-[#F5C400] font-semibold'
            : 'border-transparent text-[#243027] dark:text-[#DCE4DD] hover:bg-[#EFECE3] dark:hover:bg-[#1E2620]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <MapPin className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="leading-tight">Tamil Nadu Districts</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            expanded ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div
          id="sidebar-districts-list"
          className="mt-1 ml-3 pl-2 border-l border-[#D8D3C5] dark:border-[#2C362E] max-h-[300px] overflow-y-auto space-y-0.5 pr-1"
          role="region"
          aria-label="Tamil Nadu districts list"
        >
          <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#8E9B90]">
            35 Districts
          </p>

          {OPERATIONAL_DISTRICTS.map((district) => {
            const active = currentSlug === district.slug;
            return (
              <Link
                key={district.id}
                to={`/district/${district.slug}`}
                onClick={onSelect}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[13px] transition-colors min-w-0 ${
                  active
                    ? 'bg-[#064B2F] text-white font-semibold'
                    : 'text-[#2D3B30] dark:text-[#C8D3CA] hover:bg-[#EFECE3] dark:hover:bg-[#202822]'
                }`}
              >
                <span className="truncate">{district.name}</span>
                <DistrictMapOutline
                  districtId={district.id}
                  size={18}
                  strokeWidth={1.25}
                  className={
                    active
                      ? 'text-[#F5C400]'
                      : 'text-[#064B2F] dark:text-[#7CE0A0]'
                  }
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
