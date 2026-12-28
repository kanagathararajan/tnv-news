import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Heart,
  Mail,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  BreakingNewsState,
  User,
} from '../../types';
import { OPERATIONAL_DISTRICTS } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import {
  AdminActivityEntry,
  getAuthorActivitySummary,
  getDistrictAdminActivitySummary,
  getReaderActivitySummary,
  getSuperAdminActivitySummary,
} from '../../utils/userActivity';
import { RoleBadge, StatusBadge } from '../common/StatusBadge';

interface UserDetailsProps {
  user: User;
  users: User[];
  articles: Article[];
  comments: ArticleComment[];
  reports: ArticleReport[];
  bookmarksByUser: Record<string, string[]>;
  notifications: AppNotification[];
  breakingNews: BreakingNewsState;
  onClose: () => void;
}

interface MetricCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone?: 'default' | 'green' | 'amber' | 'red';
}

function MetricCard({ label, value, icon, tone = 'default' }: MetricCardProps) {
  const toneClasses: Record<NonNullable<MetricCardProps['tone']>, string> = {
    default: 'text-[#141A15] dark:text-white',
    green: 'text-[#064B2F] dark:text-[#7CE0A0]',
    amber: 'text-[#8A5A00] dark:text-[#FACC15]',
    red: 'text-[#991B1B] dark:text-[#FCA5A5]',
  };

  return (
    <div className="p-3.5 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#E2DCCE] dark:border-[#2E3831] flex flex-col gap-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2 text-[#556357] dark:text-[#9CA89E]">
        <span className="text-[11px] font-semibold uppercase tracking-wide leading-tight">
          {label}
        </span>
        <span className="shrink-0 opacity-85" aria-hidden="true">
          {icon}
        </span>
      </div>
      <span className={`text-xl font-bold font-mono tabular-nums ${toneClasses[tone]}`}>
        {value}
      </span>
    </div>
  );
}

function ActivityList({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: AdminActivityEntry[];
  emptyMessage: string;
}) {
  return (
    <section className="space-y-2.5" aria-label={title}>
      <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white flex items-center gap-2">
        <Activity className="h-4 w-4 text-[#064B2F] dark:text-[#F5C400]" aria-hidden="true" />
        {title}
      </h3>
      {items.length === 0 ? (
        <div className="p-4 rounded-[4px] border border-dashed border-[#D6CFC0] dark:border-[#2E3831] bg-[#FAF8F3] dark:bg-[#1A201C] text-xs text-[#626B64] dark:text-[#9CA89E]">
          {emptyMessage}
        </div>
      ) : (
        <ul className="divide-y divide-[#EAE4D7] dark:divide-[#29322C] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[4px] bg-white dark:bg-[#141815]">
          {items.map((item) => (
            <li key={item.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-semibold text-[#141A15] dark:text-white">
                  {item.action}
                </p>
                <p className="text-xs text-[#556357] dark:text-[#A4B0A6] break-words">
                  {item.detail}
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#6E7D70] dark:text-[#929F94] whitespace-nowrap shrink-0 tabular-nums">
                {item.timestamp ? formatShortDate(item.timestamp) : '—'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Reusable User Details modal for Super Admin → User Management.
 * Dynamically displays strictly role-relevant metrics and records from live app state.
 */
export function UserDetails({
  user,
  users,
  articles,
  comments,
  reports,
  bookmarksByUser,
  notifications,
  breakingNews,
  onClose,
}: UserDetailsProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const readerSummary = useMemo(
    () =>
      user.role === 'reader'
        ? getReaderActivitySummary(user, articles, comments, bookmarksByUser)
        : null,
    [user, articles, comments, bookmarksByUser],
  );

  const authorSummary = useMemo(
    () =>
      user.role === 'volunteer_author'
        ? getAuthorActivitySummary(user, articles)
        : null,
    [user, articles],
  );

  const districtAdminSummary = useMemo(
    () =>
      user.role === 'district_admin'
        ? getDistrictAdminActivitySummary(user, articles, reports, notifications)
        : null,
    [user, articles, reports, notifications],
  );

  const superAdminSummary = useMemo(
    () =>
      user.role === 'super_admin'
        ? getSuperAdminActivitySummary(
            user,
            users,
            OPERATIONAL_DISTRICTS.length,
            articles,
            reports,
            notifications,
            breakingNews,
          )
        : null,
    [user, users, articles, reports, notifications, breakingNews],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-details-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] border-t-[3px] border-t-[#064B2F] dark:border-t-[#F5C400] rounded-[6px] shadow-[0_14px_36px_rgba(0,0,0,0.22)]">
        {/* Header / User Identity */}
        <div className="sticky top-0 z-10 bg-white dark:bg-[#171D19] px-6 py-4 border-b border-[#EAE4D7] dark:border-[#29322C] flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="h-12 w-12 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 border-2 border-[#064B2F]/15 dark:border-[#F5C400]/30"
              style={{ backgroundColor: user.avatarColor || '#064B2F' }}
              aria-hidden="true"
            >
              {user.avatarInitials}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="user-details-modal-title"
                  className="font-serif text-xl font-bold text-[#141A15] dark:text-white truncate"
                >
                  {user.name}
                </h2>
                <RoleBadge role={user.role} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#556357] dark:text-[#A4B0A6]">
                <span className="inline-flex items-center gap-1 font-mono break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Joined {formatShortDate(user.joinedAt)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close User Details dialog"
            className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white hover:bg-[#F3EFE6] dark:hover:bg-[#232B25] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {user.bio && (
            <p className="text-sm text-[#3C4B3E] dark:text-[#CBD5CE] leading-relaxed bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#EAE4D7] dark:border-[#29322C] rounded-[4px] px-4 py-3">
              {user.bio}
            </p>
          )}

          {/* READER ACTIVITY SUMMARY */}
          {user.role === 'reader' && readerSummary && (
            <section className="space-y-3" aria-label="Reader Activity Summary">
              <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                Reader Activity Summary
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <MetricCard
                  label="Articles Saved"
                  value={readerSummary.articlesSaved}
                  icon={<Bookmark className="h-4 w-4" />}
                  tone="green"
                />
                <MetricCard
                  label="Articles Liked"
                  value={readerSummary.articlesLiked}
                  icon={<Heart className="h-4 w-4" />}
                />
                <MetricCard
                  label="Comments"
                  value={readerSummary.commentsCount}
                  icon={<MessageSquare className="h-4 w-4" />}
                />
              </div>
              {readerSummary.articlesSaved === 0 &&
                readerSummary.articlesLiked === 0 &&
                readerSummary.commentsCount === 0 && (
                  <p className="text-xs text-[#626B64] dark:text-[#9CA89E]">
                    No reader engagement recorded yet for this account.
                  </p>
                )}
            </section>
          )}

          {/* AUTHOR ACTIVITY SUMMARY */}
          {user.role === 'volunteer_author' && authorSummary && (
            <div className="space-y-6">
              <section className="space-y-3" aria-label="Author Activity Summary">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  Author Activity Summary
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <MetricCard
                    label="Total Articles Written"
                    value={authorSummary.totalArticlesWritten}
                    icon={<FileText className="h-4 w-4" />}
                  />
                  <MetricCard
                    label="Published Articles"
                    value={authorSummary.publishedArticles}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    tone="green"
                  />
                  <MetricCard
                    label="Pending Articles"
                    value={authorSummary.pendingArticles}
                    icon={<Clock className="h-4 w-4" />}
                    tone={authorSummary.pendingArticles > 0 ? 'amber' : 'default'}
                  />
                  <MetricCard
                    label="Rejected Articles"
                    value={authorSummary.rejectedArticles}
                    icon={<XCircle className="h-4 w-4" />}
                    tone={authorSummary.rejectedArticles > 0 ? 'red' : 'default'}
                  />
                  <MetricCard
                    label="Districts Covered"
                    value={authorSummary.districtsCoveredCount}
                    icon={<MapPin className="h-4 w-4" />}
                  />
                </div>
              </section>

              <section className="space-y-2.5" aria-label="Recent Articles">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  Recent Articles
                </h3>
                {authorSummary.recentArticles.length === 0 ? (
                  <div className="p-4 rounded-[4px] border border-dashed border-[#D6CFC0] dark:border-[#2E3831] bg-[#FAF8F3] dark:bg-[#1A201C] text-xs text-[#626B64] dark:text-[#9CA89E]">
                    No submitted articles found for this author yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#DFD9CC] dark:border-[#2E3831] rounded-[4px]">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#FAF8F3] dark:bg-[#1E2520] text-[#556357] dark:text-[#A4B0A6]">
                        <tr className="border-b border-[#EAE4D7] dark:border-[#29322C]">
                          <th className="px-3.5 py-2.5 font-semibold">Article Title</th>
                          <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">District</th>
                          <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Date</th>
                          <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE4D7] dark:divide-[#29322C] bg-white dark:bg-[#141815]">
                        {authorSummary.recentArticles.map((item) => (
                          <tr key={item.id} className="hover:bg-[#FAF8F3] dark:hover:bg-[#1E241F]">
                            <td className="px-3.5 py-2.5 font-medium text-[#141A15] dark:text-white min-w-[200px]">
                              {item.isPublished ? (
                                <Link
                                  to={`/article/${item.id}`}
                                  onClick={onClose}
                                  className="hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline"
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                item.title
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap text-[#3C4B3E] dark:text-[#C5CFC7]">
                              {item.districtName}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap font-mono tabular-nums text-[#556357] dark:text-[#A4B0A6]">
                              {formatShortDate(item.date)}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <StatusBadge status={item.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* DISTRICT ADMIN ACTIVITY SUMMARY */}
          {user.role === 'district_admin' && districtAdminSummary && (
            <div className="space-y-6">
              <section className="space-y-3" aria-label="District Admin Activity Summary">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  District Admin Activity Summary
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <MetricCard
                    label="Assigned Districts"
                    value={districtAdminSummary.assignedDistrictsCount}
                    icon={<MapPin className="h-4 w-4" />}
                    tone="green"
                  />
                  <MetricCard
                    label="Pending Reviews"
                    value={districtAdminSummary.pendingReviews}
                    icon={<Clock className="h-4 w-4" />}
                    tone={districtAdminSummary.pendingReviews > 0 ? 'amber' : 'default'}
                  />
                  <MetricCard
                    label="Approved Articles"
                    value={districtAdminSummary.approvedArticles}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    tone="green"
                  />
                  <MetricCard
                    label="Rejected Articles"
                    value={districtAdminSummary.rejectedArticles}
                    icon={<XCircle className="h-4 w-4" />}
                    tone={districtAdminSummary.rejectedArticles > 0 ? 'red' : 'default'}
                  />
                  <MetricCard
                    label="Unresolved Reports"
                    value={districtAdminSummary.unresolvedReports}
                    icon={<Flag className="h-4 w-4" />}
                    tone={districtAdminSummary.unresolvedReports > 0 ? 'red' : 'default'}
                  />
                  <MetricCard
                    label="Resolved Reports"
                    value={districtAdminSummary.resolvedReports}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    tone="green"
                  />
                </div>
              </section>

              <section className="space-y-2" aria-label="Assigned Districts">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  Assigned Districts
                </h3>
                {districtAdminSummary.assignedDistrictNames.length === 0 ? (
                  <p className="text-xs italic text-[#626B64] dark:text-[#9CA89E]">
                    No districts currently assigned.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {districtAdminSummary.assignedDistrictNames.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-[4px] bg-[#E7F4EC] dark:bg-[#143020] text-[#064B2F] dark:text-[#7CE0A0] border border-[#B8DEC6] dark:border-[#245939]"
                      >
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <ActivityList
                title="Recent Administrative Activities"
                items={districtAdminSummary.recentActivities}
                emptyMessage="No recent administrative actions recorded for this District Admin yet."
              />
            </div>
          )}

          {/* SUPER ADMIN ACTIVITY SUMMARY */}
          {user.role === 'super_admin' && superAdminSummary && (
            <div className="space-y-6">
              <section className="space-y-3" aria-label="Super Admin Activity Summary">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  Super Admin Activity Summary
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MetricCard
                    label="Total Users Managed"
                    value={superAdminSummary.totalUsersManaged}
                    icon={<Users className="h-4 w-4" />}
                    tone="green"
                  />
                  <MetricCard
                    label="Total Districts"
                    value={superAdminSummary.totalDistricts}
                    icon={<MapPin className="h-4 w-4" />}
                  />
                  <MetricCard
                    label="Administrative Activities"
                    value={superAdminSummary.administrativeActivitiesCount}
                    icon={<Activity className="h-4 w-4" />}
                  />
                  <MetricCard
                    label="System Management Permissions"
                    value={superAdminSummary.systemManagementPermissions.length}
                    icon={<ShieldCheck className="h-4 w-4" />}
                    tone="amber"
                  />
                </div>
              </section>

              <section className="space-y-2.5" aria-label="System Management Permissions">
                <h3 className="font-serif text-base font-bold text-[#141A15] dark:text-white">
                  System Management Permissions
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {superAdminSummary.systemManagementPermissions.map((permission) => (
                    <li
                      key={permission}
                      className="flex items-center gap-2 px-3 py-2 rounded-[4px] bg-[#FAF8F3] dark:bg-[#1E2520] border border-[#E2DCCE] dark:border-[#2E3831] text-xs font-medium text-[#2A332C] dark:text-[#DCE4DD]"
                    >
                      <ShieldCheck
                        className="h-3.5 w-3.5 text-[#064B2F] dark:text-[#F5C400] shrink-0"
                        aria-hidden="true"
                      />
                      {permission}
                    </li>
                  ))}
                </ul>
              </section>

              <ActivityList
                title="Recent Administrative Actions"
                items={superAdminSummary.recentActivities}
                emptyMessage="No recent administrative actions recorded for this Super Admin yet."
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#EAE4D7] dark:border-[#29322C] bg-[#FAF8F3] dark:bg-[#141815] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
