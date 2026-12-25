import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { User } from '../../types';
import { RoleBadge } from '../common/StatusBadge';

export function UserAvatar({
  src,
  alt = '',
  initials,
  color,
  className,
}: {
  src?: string;
  alt?: string;
  initials: string;
  color: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center font-bold text-white shrink-0 ${className}`}
      style={{ backgroundColor: color }}
      aria-hidden={alt ? undefined : true}
      aria-label={alt || undefined}
      role={alt ? 'img' : undefined}
    >
      {initials}
    </div>
  );
}

interface DashboardWelcomeHeaderProps {
  user: User;
  heading?: string;
  subtitle?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared personalized welcome banner for District Admin, Super Admin, and Author dashboards.
 * Always reads the user's name and avatar directly from authentication state.
 */
export function DashboardWelcomeHeader({
  user,
  heading,
  subtitle,
  meta,
  actions,
  footer,
}: DashboardWelcomeHeaderProps) {
  const titleText = heading ?? `Welcome Back, ${user.name}!`;
  const hasSubtitleRow = Boolean(subtitle || meta);
  const isCompact = !hasSubtitleRow && !footer;

  return (
    <header
      className={`bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-[3px] border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[4px] ${
        isCompact ? 'px-4 py-3.5 sm:px-5 sm:py-4' : 'p-4 sm:p-5 lg:p-6 space-y-4'
      } shadow-[0_1px_2px_rgba(0,0,0,0.03)]`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <UserAvatar
            src={user.avatarUrl}
            initials={user.avatarInitials}
            color={user.avatarColor}
            className="h-11 w-11 sm:h-12 sm:w-12 text-sm sm:text-base border-2 border-[#F5C400]"
          />
          <div className={hasSubtitleRow ? 'min-w-0 space-y-0.5' : 'min-w-0'}>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-xl sm:text-2xl lg:text-[28px] font-bold text-[#141A15] dark:text-white tracking-tight leading-tight">
                {titleText}
              </h1>
              <RoleBadge role={user.role} />
            </div>
            {hasSubtitleRow && (
              <p className="text-xs sm:text-sm text-[#566159] dark:text-[#A4B0A6] leading-snug">
                {subtitle}
                {meta && (
                  <span className={subtitle ? 'inline-block ml-1.5' : 'inline-block'}>
                    {meta}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {footer && (
        <div className="pt-3 border-t border-[#EAE4D7] dark:border-[#263029]">
          {footer}
        </div>
      )}
    </header>
  );
}

interface AdminStatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
  emphasis?: 'darkGreen' | 'green' | 'yellow' | 'red' | 'neutral';
  onClick?: () => void;
  active?: boolean;
  ariaLabel?: string;
}

export function AdminStatCard({
  label,
  value,
  helper,
  icon,
  emphasis = 'neutral',
  onClick,
  active = false,
  ariaLabel,
}: AdminStatCardProps) {
  const accentText =
    emphasis === 'darkGreen'
      ? 'text-[#064B2F] dark:text-[#6EE79D]'
      : emphasis === 'green'
        ? 'text-[#15803D] dark:text-[#86EFAC]'
        : emphasis === 'yellow'
          ? 'text-[#854D0E] dark:text-[#F5C400]'
          : emphasis === 'red'
            ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
            : 'text-[#141A15] dark:text-white';

  const topRule =
    emphasis === 'darkGreen'
      ? 'border-t-[#064B2F] dark:border-t-[#6EE79D]'
      : emphasis === 'green'
        ? 'border-t-[#15803D] dark:border-t-[#86EFAC]'
        : emphasis === 'yellow'
          ? 'border-t-[#F5C400]'
          : emphasis === 'red'
            ? 'border-t-[#B91C1C] dark:border-t-[#FCA5A5]'
            : 'border-t-[#8C8574] dark:border-t-[#58635B]';

  const iconBg =
    emphasis === 'darkGreen'
      ? 'bg-[#EAF1EC] text-[#064B2F] dark:bg-[#173022] dark:text-[#6EE79D]'
      : emphasis === 'green'
        ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#143020] dark:text-[#86EFAC]'
        : emphasis === 'yellow'
          ? 'bg-[#FEF6D8] text-[#854D0E] dark:bg-[#362B0B] dark:text-[#F5C400]'
          : emphasis === 'red'
            ? 'bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3B1616] dark:text-[#FCA5A5]'
            : 'bg-[#F3EFE6] text-[#4A574C] dark:bg-[#232B25] dark:text-[#C5CFC7]';

  const baseClass = `group w-full h-full min-h-[126px] text-left bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] border-t-[3px] ${topRule} rounded-[4px] p-4 sm:p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]`;

  const interactiveClass = onClick
    ? 'cursor-pointer hover:bg-[#FAF8F3] dark:hover:bg-[#1D2520] hover:border-[#064B2F]/45 dark:hover:border-[#F5C400]/55 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]'
    : '';

  const activeClass = active ? 'ring-1 ring-[#064B2F] dark:ring-[#F5C400]' : '';

  const inner = (
    <>
      <div className="flex items-start justify-between gap-2 w-full">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#566159] dark:text-[#9CA89E] leading-snug">
          {label}
        </p>
        {icon && (
          <span
            className={`h-7 w-7 rounded-[4px] inline-flex items-center justify-center shrink-0 ${iconBg}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      <p className={`mt-2.5 font-serif text-2xl xl:text-[30px] font-bold tabular-nums leading-none ${accentText}`}>
        {value}
      </p>

      {(helper || onClick) && (
        <div className="mt-2.5 pt-2 border-t border-[#F0ECE2] dark:border-[#242D27] flex items-center justify-between gap-2 w-full">
          <p className="text-xs text-[#5B665E] dark:text-[#9CA89E] leading-snug">
            {helper ?? ''}
          </p>
          {onClick && (
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 text-[#064B2F] dark:text-[#F5C400] transition-transform duration-150 motion-reduce:transition-none group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel ?? `${label}: ${value}${helper ? `. ${helper}` : ''}`}
        aria-pressed={active ? true : undefined}
        className={`${baseClass} ${interactiveClass} ${activeClass}`}
      >
        {inner}
      </button>
    );
  }

  return <div className={`${baseClass} ${activeClass}`}>{inner}</div>;
}

interface AdminTableProps {
  headers: string[];
  children: React.ReactNode;
}

export function AdminTable({
  headers,
  caption,
  children,
}: AdminTableProps & { caption?: string }) {
  return (
    <div className="w-full overflow-x-auto border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] bg-white dark:bg-[#161C18]">
      <table className="w-full text-left border-collapse min-w-[640px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[#DFD9CC] dark:border-[#29322C] bg-[#F5F2EB] dark:bg-[#141915]">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-3 text-xs font-semibold text-[#3C4B3E] dark:text-[#B9C4BB] tracking-wide whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAE4D7] dark:divide-[#263029] text-sm">
          {children}
        </tbody>
      </table>
    </div>
  );
}
