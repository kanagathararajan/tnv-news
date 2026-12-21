import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { formatRelativeTime } from '../../utils/newsLogic';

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

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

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
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadNotificationCount > 0 ? `, ${unreadNotificationCount} unread` : ''}`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center h-9 w-9 rounded-md text-white/90 hover:text-[#FACC15] hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px]" />
        {currentUser && unreadNotificationCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FACC15] text-[#111812] text-[10px] font-bold flex items-center justify-center leading-none tabular-nums">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {open && currentUser && (
        <div
          className="absolute right-0 mt-2 w-[320px] sm:w-[360px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1A1E1B] border border-[#CFD8CE] dark:border-[#344036] rounded-md shadow-xl z-50 overflow-hidden"
          role="region"
          aria-label="In-app notifications"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#E3E8E1] dark:border-[#2C352E] bg-[#F7F9F5] dark:bg-[#161B17]">
            <span className="text-sm font-semibold text-[#104D2B] dark:text-white">
              Notifications
            </span>
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#176B3A] dark:text-[#FACC15] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[#E7ECE5] dark:divide-[#29312B]">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#5E6D61] dark:text-[#9CA89E]">
                No notifications yet.
              </p>
            ) : (
              notifications.slice(0, 6).map((n) => {
                const isRead = n.readByUserIds.includes(currentUser.id);
                return (
                  <Link
                    key={n.id}
                    to={`/article/${n.articleId}`}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setOpen(false);
                    }}
                    className={`block px-4 py-3 transition-colors hover:bg-[#F3F6F1] dark:hover:bg-[#232A24] ${
                      !isRead ? 'bg-[#F0F7F2] dark:bg-[#1B271F]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#556357] dark:text-[#9CA89E]">
                      <span className="font-semibold text-[#176B3A] dark:text-[#FACC15]">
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
            className="block text-center py-2.5 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] border-t border-[#E3E8E1] dark:border-[#2C352E] hover:bg-[#F7F9F5] dark:hover:bg-[#232A24]"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
