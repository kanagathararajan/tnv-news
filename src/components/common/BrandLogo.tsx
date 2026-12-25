import { useState } from 'react';
import { BRAND_LOGO_URL } from '../../styles/theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showMotto?: boolean;
  hideMottoOnMobile?: boolean;
  onDark?: boolean;
}

export function BrandLogo({
  size = 'md',
  showMotto = false,
  hideMottoOnMobile = false,
  onDark = false,
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'h-8 w-8 sm:h-9 sm:w-9'
      : size === 'lg'
        ? 'h-16 w-16'
        : 'h-10 w-10';

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0">
      <span
        className={`${dims} rounded-full overflow-hidden bg-white shrink-0 border border-[#FACC15]/70 flex items-center justify-center`}
      >
        {!imgFailed ? (
          <img
            src={BRAND_LOGO_URL}
            alt="Tamil Nadu Volunteers official emblem"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-serif font-bold text-[#176B3A] text-sm">
            TNV
          </span>
        )}
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif font-bold tracking-tight whitespace-nowrap ${
            size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[16px] sm:text-[17px]' : 'text-lg'
          } ${onDark ? 'text-white' : 'text-[#063F22] dark:text-white'}`}
        >
          TNV <span className={onDark ? 'text-[#FACC15]' : 'text-[#063F22] dark:text-[#FACC15]'}>News</span>
        </span>
        {showMotto && (
          <span
            className={`${hideMottoOnMobile ? 'hidden sm:block' : 'block'} text-[10px] font-medium tracking-wide mt-0.5 whitespace-nowrap ${
              onDark ? 'text-white/80' : 'text-[#4B584E] dark:text-[#B4BFB6]'
            }`}
          >
            Tamil Nadu Volunteers
          </span>
        )}
      </span>
    </span>
  );
}
