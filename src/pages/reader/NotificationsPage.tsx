import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import { formatRelativeTime, getNotificationRoute } from '../../utils/newsLogic';
import { EmptyState } from '../../components/common/States';

export function NotificationsPage() {
  const {
    currentUser,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view notifications"
        description="Stay informed when District Admins approve new reports for districts you follow."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white">
            Login
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
            Notifications
          </h1>
          <p className="text-sm text-[#556357] dark:text-[#A4B0A6] mt-1 tabular-nums">
            {unreadNotificationCount} unread alerts
          </p>
        </div>
        {unreadNotificationCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border border-[#C6D1C4] dark:border-[#39423A] text-[#176B3A] dark:text-[#FACC15] hover:bg-[#EFF4ED] dark:hover:bg-[#222923] cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications available."
          description="Notifications will appear here when articles are published or editorial updates are dispatched."
        />
      ) : (
        <div className="divide-y divide-[#DCE2D9] dark:divide-[#2B332C] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm bg-white dark:bg-[#1A1E1B]">
          {notifications.map((n) => {
            const isRead = n.readByUserIds.includes(currentUser.id);
            return (
              <Link
                key={n.id}
                to={getNotificationRoute(n, currentUser)}
                onClick={() => markNotificationRead(n.id)}
                className={`block p-4 transition-colors hover:bg-[#F3F6F1] dark:hover:bg-[#232A24] ${
                  !isRead ? 'bg-[#EFF7F2] dark:bg-[#1A261E]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#176B3A] dark:text-[#FACC15]">
                    {getDistrictName(n.districtId)}
                  </span>
                  <span className="text-[#5E6D61] dark:text-[#9AA89C] tabular-nums">
                    {formatRelativeTime(n.createdAt)} · {isRead ? 'Read' : 'Unread'}
                  </span>
                </div>
                <h2 className="mt-1 font-serif text-lg font-bold text-[#141A15] dark:text-white">
                  {n.headline}
                </h2>
                <p className="mt-0.5 text-sm text-[#4F5D51] dark:text-[#B4C0B6]">
                  {n.message}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
