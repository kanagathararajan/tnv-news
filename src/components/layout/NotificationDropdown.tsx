import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { formatRelativeTime, getNotificationRoute } from '../../utils/newsLogic';

export function NotificationDropdown() {
  const {
    currentUser,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    openLoginPrompt,
  } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const handleToggle = () => {
    if (!currentUser) {
      openLoginPrompt('view district notifications');
      return;
    }
    setOpen((prev) => !prev);
  };

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadNotificationCount > 0 ? `, ${unreadNotificationCount} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative inline-flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-[4px] text-white/95 hover:text-[#F5C400] hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px]" />
        {currentUser && unreadNotificationCount > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && currentUser && (
        <div
          className="absolute right-0 mt-2 w-[320px] sm:w-[360px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] shadow-[0_8px_24px_rgba(0,0,0,0.14)] z-50 overflow-hidden"
          role="region"
          aria-label="In-app notifications"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAE4D7] dark:border-[#29322C] bg-[#FBF9F4] dark:bg-[#141915]">
            <span className="text-sm font-semibold text-[#064B2F] dark:text-white">
              Notifications
            </span>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#064B2F] dark:text-[#F5C400] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#EAE4D7] dark:divide-[#263029]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#626B64] dark:text-[#9CA89E]">
                No notifications available.
              </p>
            ) : (
              notifications.slice(0, 6).map((n) => {
                const isRead = n.readByUserIds.includes(currentUser.id);
                return (
                  <Link
                    key={n.id}
                    to={getNotificationRoute(n, currentUser)}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setOpen(false);
                    }}
                    className={`block px-4 py-3 transition-colors hover:bg-[#F5F1E8] dark:hover:bg-[#232A24] ${
                      !isRead ? 'bg-[#EEF5F0] dark:bg-[#1B271F]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#626B64] dark:text-[#9CA89E]">
                      <span className="font-semibold text-[#064B2F] dark:text-[#F5C400]">
                        {getDistrictName(n.districtId)}
                      </span>
                      <span className="tabular-nums">
                        {formatRelativeTime(n.createdAt)} · {isRead ? 'Read' : 'Unread'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#141A15] dark:text-[#EEF2EC] line-clamp-2 leading-snug">
                      {n.headline}
                    </p>
                  </Link>
                );
              })
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block text-center py-2.5 text-xs font-semibold text-[#064B2F] dark:text-[#F5C400] border-t border-[#EAE4D7] dark:border-[#29322C] hover:bg-[#FBF9F4] dark:hover:bg-[#232A24]"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
