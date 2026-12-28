import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  ArticleStatus,
  BreakingNewsState,
  User,
} from '../types';
import { getDistrictName } from '../mock/districts';

export interface ReaderActivitySummary {
  articlesSaved: number;
  articlesLiked: number;
  commentsCount: number;
}

export interface AuthorRecentArticleItem {
  id: string;
  title: string;
  districtId: string;
  districtName: string;
  date: string;
  status: ArticleStatus;
  isPublished: boolean;
}

export interface AuthorActivitySummary {
  totalArticlesWritten: number;
  publishedArticles: number;
  pendingArticles: number;
  rejectedArticles: number;
  districtsCoveredCount: number;
  districtIds: string[];
  recentArticles: AuthorRecentArticleItem[];
}

export interface AdminActivityEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  category: 'moderation' | 'report' | 'district' | 'breaking';
}

export interface DistrictAdminActivitySummary {
  assignedDistrictIds: string[];
  assignedDistrictNames: string[];
  assignedDistrictsCount: number;
  pendingReviews: number;
  approvedArticles: number;
  rejectedArticles: number;
  unresolvedReports: number;
  resolvedReports: number;
  recentActivities: AdminActivityEntry[];
}

export interface SuperAdminActivitySummary {
  totalUsersManaged: number;
  totalDistricts: number;
  administrativeActivitiesCount: number;
  systemManagementPermissions: string[];
  recentActivities: AdminActivityEntry[];
}

export const SUPER_ADMIN_PERMISSIONS: readonly string[] = [
  'User directory oversight',
  'District admin assignments',
  'Platform-wide article moderation',
  'Report resolution & escalation handling',
  'Breaking news controls',
  'Featured & Top Story curation',
];

function safeTimeMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const v of values) {
    if (!v || seen.has(v)) continue;
    seen.add(v);
    result.push(v);
  }
  return result;
}

/**
 * Computes Reader-only engagement statistics from actual records.
 * Never includes authoring or moderation metrics.
 */
export function getReaderActivitySummary(
  user: User,
  articles: Article[],
  comments: ArticleComment[],
  bookmarksByUser: Record<string, string[]>,
): ReaderActivitySummary {
  const bookmarkIds = new Set(bookmarksByUser[user.id] ?? []);
  const approvedArticles = articles.filter((a) => a.status === 'approved');

  const articlesSaved = approvedArticles.filter((a) => bookmarkIds.has(a.id)).length;
  const articlesLiked = approvedArticles.filter(
    (a) => Array.isArray(a.likedByUserIds) && a.likedByUserIds.includes(user.id),
  ).length;

  let commentsCount = 0;
  for (const comment of comments) {
    if (comment.authorId === user.id) commentsCount += 1;
    if (Array.isArray(comment.replies)) {
      for (const reply of comment.replies) {
        if (reply.authorId === user.id) commentsCount += 1;
      }
    }
  }

  return {
    articlesSaved,
    articlesLiked,
    commentsCount,
  };
}

/**
 * Computes Author-only writing and submission statistics from actual records.
 * Excludes private author drafts so Super Admin views only submitted/moderated stories.
 */
export function getAuthorActivitySummary(
  user: User,
  articles: Article[],
  recentLimit = 6,
): AuthorActivitySummary {
  const authored = articles.filter(
    (a) => a.status !== 'draft' && a.authorId === user.id,
  );

  const publishedArticles = authored.filter((a) => a.status === 'approved').length;
  const pendingArticles = authored.filter((a) => a.status === 'pending').length;
  const rejectedArticles = authored.filter((a) => a.status === 'rejected').length;

  const districtIds = uniqueStrings(authored.map((a) => a.districtId)).sort((a, b) =>
    getDistrictName(a).localeCompare(getDistrictName(b)),
  );

  const recentArticles: AuthorRecentArticleItem[] = [...authored]
    .sort((a, b) => {
      const aDate = a.status === 'approved' ? a.publishedAt || a.submittedAt : a.submittedAt;
      const bDate = b.status === 'approved' ? b.publishedAt || b.submittedAt : b.submittedAt;
      return safeTimeMs(bDate) - safeTimeMs(aDate);
    })
    .slice(0, recentLimit)
    .map((a) => ({
      id: a.id,
      title: a.title,
      districtId: a.districtId,
      districtName: getDistrictName(a.districtId),
      date: a.status === 'approved' ? a.publishedAt || a.submittedAt : a.submittedAt,
      status: a.status,
      isPublished: a.status === 'approved',
    }));

  return {
    totalArticlesWritten: authored.length,
    publishedArticles,
    pendingArticles,
    rejectedArticles,
    districtsCoveredCount: districtIds.length,
    districtIds,
    recentArticles,
  };
}

function isDistrictAssignmentHeadline(headline: string): boolean {
  const h = headline.toLowerCase();
  return (
    h.includes('district reassigned') ||
    h.includes('new district assigned') ||
    h.includes('district assigned') ||
    h.includes('district unassigned')
  );
}

/**
 * Computes District Admin-only moderation, report, and assignment statistics
 * scoped strictly to the admin's currently assigned operational districts.
 */
export function getDistrictAdminActivitySummary(
  user: User,
  articles: Article[],
  reports: ArticleReport[],
  notifications: AppNotification[],
  recentLimit = 8,
): DistrictAdminActivitySummary {
  const assignedDistrictIds = uniqueStrings(user.assignedDistrictIds ?? []);
  const assignedSet = new Set(assignedDistrictIds);
  const assignedDistrictNames = assignedDistrictIds.map(getDistrictName);

  const scopedArticles = articles.filter(
    (a) => a.status !== 'draft' && assignedSet.has(a.districtId),
  );
  const pendingReviews = scopedArticles.filter((a) => a.status === 'pending').length;
  const approvedArticles = scopedArticles.filter((a) => a.status === 'approved').length;
  const rejectedArticles = scopedArticles.filter((a) => a.status === 'rejected').length;

  const scopedReports = reports.filter((r) => assignedSet.has(r.districtId));
  const unresolvedReports = scopedReports.filter((r) => r.status !== 'resolved').length;
  const resolvedReports = scopedReports.filter((r) => r.status === 'resolved').length;

  const activities: AdminActivityEntry[] = [];
  const seenIds = new Set<string>();

  const pushActivity = (entry: AdminActivityEntry) => {
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    activities.push(entry);
  };

  for (const r of reports) {
    if (r.reviewedByUserId !== user.id) continue;
    const statusLabel =
      r.status === 'resolved'
        ? 'Resolved reader report'
        : r.status === 'escalated'
          ? 'Escalated report to Super Admin'
          : 'Marked report under review';
    pushActivity({
      id: `report-${r.id}`,
      action: statusLabel,
      detail: `${getDistrictName(r.districtId)} · ${r.articleTitle}`,
      timestamp: r.reviewedAt || r.submittedAt,
      category: 'report',
    });
  }

  for (const a of articles) {
    if (a.removedByUserId !== user.id) continue;
    pushActivity({
      id: `removed-${a.id}`,
      action: 'Removed article',
      detail: `${getDistrictName(a.districtId)} · ${a.title}`,
      timestamp: a.removedAt || a.submittedAt,
      category: 'moderation',
    });
  }

  for (const n of notifications) {
    if (n.userId !== user.id) continue;
    if (isDistrictAssignmentHeadline(n.headline)) {
      pushActivity({
        id: `notif-${n.id}`,
        action: n.headline,
        detail: n.message,
        timestamp: n.createdAt,
        category: 'district',
      });
    } else if (n.type === 'moderation' && n.headline.toLowerCase().includes('article')) {
      pushActivity({
        id: `notif-${n.id}`,
        action: n.headline,
        detail: n.message,
        timestamp: n.createdAt,
        category: 'moderation',
      });
    }
  }

  const recentActivities = activities
    .sort((a, b) => safeTimeMs(b.timestamp) - safeTimeMs(a.timestamp))
    .slice(0, recentLimit);

  return {
    assignedDistrictIds,
    assignedDistrictNames,
    assignedDistrictsCount: assignedDistrictIds.length,
    pendingReviews,
    approvedArticles,
    rejectedArticles,
    unresolvedReports,
    resolvedReports,
    recentActivities,
  };
}

/**
 * Computes Super Admin platform-management statistics and recorded actions
 * from actual store records.
 */
export function getSuperAdminActivitySummary(
  user: User,
  users: User[],
  totalOperationalDistricts: number,
  articles: Article[],
  reports: ArticleReport[],
  notifications: AppNotification[],
  breakingNews: BreakingNewsState,
  recentLimit = 8,
): SuperAdminActivitySummary {
  const activities: AdminActivityEntry[] = [];
  const seenIds = new Set<string>();

  const pushActivity = (entry: AdminActivityEntry) => {
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    activities.push(entry);
  };

  for (const a of articles) {
    if (a.removedByUserId === user.id || (a.status === 'removed' && a.removedByName === user.name)) {
      pushActivity({
        id: `removed-${a.id}`,
        action: 'Removed article',
        detail: `${getDistrictName(a.districtId)} · ${a.title}`,
        timestamp: a.removedAt || a.submittedAt,
        category: 'moderation',
      });
    }
    if (a.isFeatured && a.featuredAt && a.featuredBy === user.name) {
      pushActivity({
        id: `featured-${a.id}`,
        action: 'Added article to Featured News',
        detail: `${getDistrictName(a.districtId)} · ${a.title}`,
        timestamp: a.featuredAt,
        category: 'moderation',
      });
    }
    if (a.isTopStory && a.topStoryAt && a.topStoryBy === user.name) {
      pushActivity({
        id: `topstory-${a.id}`,
        action: 'Added article to Top Stories',
        detail: `${getDistrictName(a.districtId)} · ${a.title}`,
        timestamp: a.topStoryAt,
        category: 'moderation',
      });
    }
  }

  for (const r of reports) {
    if (r.reviewedByUserId === user.id || r.reviewedByName === user.name) {
      const action =
        r.status === 'resolved'
          ? 'Resolved reader report'
          : r.status === 'escalated'
            ? 'Reviewed escalated report'
            : 'Marked report under review';
      pushActivity({
        id: `report-${r.id}`,
        action,
        detail: `${getDistrictName(r.districtId)} · ${r.articleTitle}`,
        timestamp: r.reviewedAt || r.submittedAt,
        category: 'report',
      });
    } else if (r.status === 'escalated' || r.escalatedToSuperAdmin) {
      pushActivity({
        id: `escalated-${r.id}`,
        action: 'Escalated report awaiting Super Admin',
        detail: `${getDistrictName(r.districtId)} · ${r.articleTitle}`,
        timestamp: r.escalatedAt || r.reviewedAt || r.submittedAt,
        category: 'report',
      });
    }
  }

  if (breakingNews.updatedAt && breakingNews.updatedByName === user.name) {
    pushActivity({
      id: `breaking-${breakingNews.updatedAt}`,
      action: breakingNews.isActive ? 'Updated active breaking news banner' : 'Updated breaking news banner',
      detail: breakingNews.headline || 'Breaking news alert updated',
      timestamp: breakingNews.updatedAt,
      category: 'breaking',
    });
  }

  for (const n of notifications) {
    if (isDistrictAssignmentHeadline(n.headline)) {
      pushActivity({
        id: `notif-${n.id}`,
        action: n.headline,
        detail: n.message,
        timestamp: n.createdAt,
        category: 'district',
      });
    } else if (n.type === 'escalation') {
      pushActivity({
        id: `notif-${n.id}`,
        action: n.headline,
        detail: n.message,
        timestamp: n.createdAt,
        category: 'report',
      });
    }
  }

  activities.sort((a, b) => safeTimeMs(b.timestamp) - safeTimeMs(a.timestamp));

  return {
    totalUsersManaged: users.length,
    totalDistricts: totalOperationalDistricts,
    administrativeActivitiesCount: activities.length,
    systemManagementPermissions: [...SUPER_ADMIN_PERMISSIONS],
    recentActivities: activities.slice(0, recentLimit),
  };
}
