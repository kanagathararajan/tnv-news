import { useMemo } from 'react';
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
  Users,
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
  getAuthorActivitySummary,
  getDistrictAdminActivitySummary,
  getReaderActivitySummary,
  getSuperAdminActivitySummary,
} from '../../utils/userActivity';
import { RoleBadge } from '../common/StatusBadge';

interface UserDetailsProps {
  user: User;
  users: User[];
  articles: Article[];
  comments: ArticleComment[];
  reports: ArticleReport[];
  bookmarksByUser: Record<string, string[]>;
  notifications: AppNotification[];
  breakingNews: BreakingNewsState;
}

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  tone?: 'default' | 'green' | 'amber' | 'red';
}

function StatCard({ label, value, icon, tone = 'default' }: StatCardProps) {
  const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
    default: 'text-[#141A15] dark:text-white',
    green: 'text-[#064B2F] dark:text-[#7CE0A0]',
    amber: 'text-[#8A5A00] dark:text-[#FACC15]',
    red: 'text-[#991B1B] dark:text-[#FCA5A5]',
  };

  return (
    <div className="px-3.5 py-2.5 rounded-[4px] bg-white dark:bg-[#171D19] border border-[#E2DCCE] dark:border-[#2C362F] flex flex-col justify-between gap-1.5 min-w-0">
      <div className="flex items-start justify-between gap-2 text-[#5B685D] dark:text-[#9CA89E]">
        <span className="text-[11px] font-semibold uppercase tracking-wide leading-tight">
          {label}
        </span>
        <span className="shrink-0 opacity-80" aria-hidden="true">
          {icon}
        </span>
      </div>
      <span className={`text-lg font-bold font-mono tabular-nums leading-none ${toneClasses[tone]}`}>
        {value}
      </span>
    </div>
  );
}

interface ActivityItem {
  label: string;
  value: string | null;
}

function ActivityOverviewSection({ items }: { items: ActivityItem[] }) {
  const available = items.filter((item): item is { label: string; value: string } =>
    Boolean(item.value),
  );

  return (
    <section className="space-y-2 min-w-0" aria-label="Activity Overview">
      <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
        <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Activity Overview
      </h4>
      {available.length === 0 ? (
        <p className="text-xs italic text-[#626B64] dark:text-[#9CA89E]">
          No recorded activity yet.
        </p>
      ) : (
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {available.map((item) => (
            <div
              key={item.label}
              className="px-3 py-2 rounded-[4px] bg-white dark:bg-[#171D19] border border-[#E6E0D3] dark:border-[#2A332C] min-w-0"
            >
              <dt className="text-[10.5px] font-semibold text-[#5B685D] dark:text-[#9CA89E] leading-tight">
                {item.label}
              </dt>
              <dd className="mt-0.5 text-xs font-medium font-mono tabular-nums text-[#141A15] dark:text-[#EEF2EC]">
                {formatShortDate(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/**
 * Inline expandable details panel rendered directly beneath a selected user row
 * inside Super Admin → User Management.
 * Displays strictly role-relevant, tracked metrics with zero duplicate identity fields.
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
}: UserDetailsProps) {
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
        ? getAuthorActivitySummary(user, articles, notifications)
        : null,
    [user, articles, notifications],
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
    <div className="tnv-expand-panel bg-[#F6F9F6] dark:bg-[#131B16] border-t border-[#D7E2D9] dark:border-[#26342B] border-b-2 border-b-[#064B2F]/25 dark:border-b-[#F5C400]/30">
      <div className="sticky left-0 w-full max-w-[calc(100vw-2.25rem)] md:max-w-none px-4 sm:px-5 py-4 space-y-4">
        {/* UPPER SECTION: Common Profile Info + Role-Specific Statistical Cards */}
        <div className="flex flex-col xl:flex-row xl:items-center gap-4">
        {/* Common user identity (displayed once — never duplicated below) */}
        <div className="flex items-center gap-3 min-w-0 xl:w-[300px] xl:shrink-0">
          <div
            className="h-11 w-11 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 border-2 border-[#064B2F]/15 dark:border-[#F5C400]/30"
            style={{ backgroundColor: user.avatarColor || '#064B2F' }}
            aria-hidden="true"
          >
            {user.avatarInitials}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-[17px] font-bold text-[#141A15] dark:text-white leading-tight break-words">
                {user.name}
              </h3>
              <RoleBadge role={user.role} />
            </div>
            <div className="flex flex-col gap-0.5 text-xs text-[#556357] dark:text-[#A4B0A6]">
              <span className="inline-flex items-center gap-1.5 font-mono break-all">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {user.email}
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Registered {formatShortDate(user.joinedAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Role-specific stat cards */}
        <div className="flex-1 min-w-0">
          {user.role === 'reader' && readerSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <StatCard
                label="Saved Articles"
                value={readerSummary.articlesSaved}
                icon={<Bookmark className="h-4 w-4" />}
                tone={readerSummary.articlesSaved > 0 ? 'green' : 'default'}
              />
              <StatCard
                label="Liked Articles"
                value={readerSummary.articlesLiked}
                icon={<Heart className="h-4 w-4" />}
              />
              <StatCard
                label="Comments"
                value={readerSummary.commentsCount}
                icon={<MessageSquare className="h-4 w-4" />}
              />
            </div>
          )}

          {user.role === 'volunteer_author' && authorSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <StatCard
                label="Total Articles Submitted"
                value={authorSummary.totalArticlesWritten}
                icon={<FileText className="h-4 w-4" />}
              />
              <StatCard
                label="Approved Articles"
                value={authorSummary.publishedArticles}
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="green"
              />
              <StatCard
                label="Pending Articles"
                value={authorSummary.pendingArticles}
                icon={<Clock className="h-4 w-4" />}
                tone={authorSummary.pendingArticles > 0 ? 'amber' : 'default'}
              />
              <StatCard
                label="Rejected Articles"
                value={authorSummary.rejectedArticles}
                icon={<XCircle className="h-4 w-4" />}
                tone={authorSummary.rejectedArticles > 0 ? 'red' : 'default'}
              />
            </div>
          )}

          {user.role === 'district_admin' && districtAdminSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <StatCard
                label="Articles Approved"
                value={districtAdminSummary.approvedArticles}
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="green"
              />
              <StatCard
                label="Articles Rejected"
                value={districtAdminSummary.rejectedArticles}
                icon={<XCircle className="h-4 w-4" />}
                tone={districtAdminSummary.rejectedArticles > 0 ? 'red' : 'default'}
              />
              <StatCard
                label="Pending Articles"
                value={districtAdminSummary.pendingReviews}
                icon={<Clock className="h-4 w-4" />}
                tone={districtAdminSummary.pendingReviews > 0 ? 'amber' : 'default'}
              />
              <StatCard
                label="Reports on Articles"
                value={districtAdminSummary.reportsOnArticles}
                icon={<Flag className="h-4 w-4" />}
                tone={districtAdminSummary.reportsOnArticles > 0 ? 'red' : 'default'}
              />
            </div>
          )}

          {user.role === 'super_admin' && superAdminSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <StatCard
                label="Total Users"
                value={superAdminSummary.totalUsersManaged}
                icon={<Users className="h-4 w-4" />}
                tone="green"
              />
              <StatCard
                label="Total Articles"
                value={superAdminSummary.totalArticles}
                icon={<FileText className="h-4 w-4" />}
              />
              <StatCard
                label="Assigned Districts"
                value={superAdminSummary.assignedDistrictsCount}
                icon={<MapPin className="h-4 w-4" />}
                tone="green"
              />
              <StatCard
                label="Total Reports"
                value={superAdminSummary.totalReports}
                icon={<Flag className="h-4 w-4" />}
                tone={superAdminSummary.totalReports > 0 ? 'amber' : 'default'}
              />
            </div>
          )}
        </div>
      </div>

      {/* LOWER SECTION: Role-Specific Info + Tracked Activity Overview */}
      <div className="pt-3 border-t border-[#DCE5DD] dark:border-[#243128] space-y-3.5">
        {user.role === 'district_admin' && districtAdminSummary && (
          <section className="space-y-2" aria-label="Assigned Districts">
            <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#064B2F] dark:text-[#F5C400]">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Assigned Districts
            </h4>
            {districtAdminSummary.assignedDistrictNames.length === 0 ? (
              <p className="text-xs italic text-[#626B64] dark:text-[#9CA89E]">
                No districts assigned
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {districtAdminSummary.assignedDistrictNames.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-[4px] bg-[#E3F2E8] dark:bg-[#143020] text-[#064B2F] dark:text-[#7CE0A0] border border-[#B7DEC4] dark:border-[#245939]"
                  >
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {name}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {user.role === 'reader' && readerSummary && (
          <ActivityOverviewSection
            items={[
              { label: 'Last activity', value: readerSummary.lastActivityAt },
            ]}
          />
        )}

        {user.role === 'volunteer_author' && authorSummary && (
          <ActivityOverviewSection
            items={[
              { label: 'Last activity', value: authorSummary.lastActivityAt },
              { label: 'Last article submitted', value: authorSummary.lastSubmittedAt },
              { label: 'Last article approved', value: authorSummary.lastApprovedAt },
              { label: 'Last article rejected', value: authorSummary.lastRejectedAt },
            ]}
          />
        )}

        {user.role === 'district_admin' && districtAdminSummary && (
          <ActivityOverviewSection
            items={[
              { label: 'Last activity', value: districtAdminSummary.lastActivityAt },
              { label: 'Last article approved', value: districtAdminSummary.lastApprovedAt },
              { label: 'Last article rejected', value: districtAdminSummary.lastRejectedAt },
              { label: 'Last report reviewed', value: districtAdminSummary.lastReportReviewedAt },
            ]}
          />
        )}

        {user.role === 'super_admin' && superAdminSummary && (
          <ActivityOverviewSection
            items={[
              { label: 'Last activity', value: superAdminSummary.lastActivityAt },
              { label: 'Last article moderated', value: superAdminSummary.lastArticleModeratedAt },
              { label: 'Last report reviewed', value: superAdminSummary.lastReportReviewedAt },
              {
                label: 'Last district assignment updated',
                value: superAdminSummary.lastDistrictAssignmentAt,
              },
            ]}
          />
        )}
      </div>
      </div>
    </div>
  );
}
