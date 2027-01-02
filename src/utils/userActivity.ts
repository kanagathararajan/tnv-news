import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  ArticleStatus,
  BreakingNewsState,
  User,
} from '../types';
import { OPERATIONAL_DISTRICTS, getDistrictName } from '../mock/districts';

export interface ReaderActivitySummary {
  articlesSaved: number;
  articlesLiked: number;
  commentsCount: number;
  lastActivityAt: string | null;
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
  lastActivityAt: string | null;
  lastSubmittedAt: string | null;
  lastApprovedAt: string | null;
  lastRejectedAt: string | null;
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
  totalArticlesReviewed: number;
  pendingReviews: number;
  approvedArticles: number;
  rejectedArticles: number;
  reportsOnArticles: number;
  unresolvedReports: number;
  resolvedReports: number;
  recentActivities: AdminActivityEntry[];
  lastActivityAt: string | null;
  lastApprovedAt: string | null;
  lastRejectedAt: string | null;
  lastReportReviewedAt: string | null;
}

export interface SuperAdminActivitySummary {
  totalUsersManaged: number;
  totalArticles: number;
  assignedDistrictsCount: number;
  totalDistricts: number;
  totalReports: number;
  administrativeActivitiesCount: number;
  recentActivities: AdminActivityEntry[];
  lastActivityAt: string | null;
  lastArticleModeratedAt: string | null;
  lastReportReviewedAt: string | null;
  lastDistrictAssignmentAt: string | null;
}

function safeTimeMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function latestTimestamp(values: (string | undefined | null)[]): string | null {
  let best: string | null = null;
  let bestMs = 0;
  for (const val of values) {
    const ms = safeTimeMs(val);
    if (ms > bestMs && val) {
      bestMs = ms;
      best = val;
    }
  }
  return best;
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
 * Computes Reader-only engagement statistics from actual records.
 * Never includes authoring, moderation, or untracked metrics (e.g. articles read / last login).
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
  const activityTimestamps: string[] = [];

  for (const article of approvedArticles) {
    if (!Array.isArray(article.likeEvents)) continue;
    for (const ev of article.likeEvents) {
      if (ev.userId === user.id && ev.likedAt) {
        activityTimestamps.push(ev.likedAt);
      }
    }
  }

  for (const comment of comments) {
    if (comment.authorId === user.id) {
      commentsCount += 1;
      if (comment.createdAt) activityTimestamps.push(comment.createdAt);
    }
    if (Array.isArray(comment.replies)) {
      for (const reply of comment.replies) {
        if (reply.authorId === user.id) {
          commentsCount += 1;
          if (reply.createdAt) activityTimestamps.push(reply.createdAt);
        }
      }
    }
  }

  return {
    articlesSaved,
    articlesLiked,
    commentsCount,
    lastActivityAt: latestTimestamp(activityTimestamps),
  };
}

/**
 * Computes Author-only writing and submission statistics from actual records
 * scoped strictly to the author's unique user ID. Excludes unsubmitted drafts.
 */
export function getAuthorActivitySummary(
  user: User,
  articles: Article[],
  notifications: AppNotification[] = [],
  recentLimit = 6,
): AuthorActivitySummary {
  const authored = articles.filter(
    (a) => a.status !== 'draft' && a.authorId === user.id,
  );

  const published = authored.filter((a) => a.status === 'approved');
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

  const lastSubmittedAt = latestTimestamp(authored.map((a) => a.submittedAt));
  const lastApprovedAt = latestTimestamp(published.map((a) => a.publishedAt));

  // Derive rejection timestamp strictly from real moderation notifications for this author
  const rejectionTimestamps = notifications
    .filter(
      (n) =>
        n.userId === user.id &&
        n.type === 'moderation' &&
        n.headline.toLowerCase().includes('rejected'),
    )
    .map((n) => n.createdAt);
  const lastRejectedAt = latestTimestamp(rejectionTimestamps);

  const lastActivityAt = latestTimestamp([
    lastSubmittedAt,
    lastApprovedAt,
    lastRejectedAt,
    ...authored.map((a) => a.removedAt),
  ]);

  return {
    totalArticlesWritten: authored.length,
    publishedArticles: published.length,
    pendingArticles,
    rejectedArticles,
    districtsCoveredCount: districtIds.length,
    districtIds,
    recentArticles,
    lastActivityAt,
    lastSubmittedAt,
    lastApprovedAt,
    lastRejectedAt,
  };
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
  const totalArticlesReviewed = approvedArticles + rejectedArticles;

  const scopedReports = reports.filter((r) => assignedSet.has(r.districtId));
  const reportsOnArticles = scopedReports.length;
  const unresolvedReports = scopedReports.filter((r) => r.status !== 'resolved').length;
  const resolvedReports = scopedReports.filter((r) => r.status === 'resolved').length;

  const activities: AdminActivityEntry[] = [];
  const seenIds = new Set<string>();
  const approvedTimestamps: string[] = [];
  const rejectedTimestamps: string[] = [];
  const reportReviewedTimestamps: string[] = [];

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
    const ts = r.reviewedAt || r.submittedAt;
    if (r.reviewedAt) reportReviewedTimestamps.push(r.reviewedAt);
    pushActivity({
      id: `report-${r.id}`,
      action: statusLabel,
      detail: `${getDistrictName(r.districtId)} · ${r.articleTitle}`,
      timestamp: ts,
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
    const h = n.headline.toLowerCase();
    if (isDistrictAssignmentHeadline(n.headline)) {
      pushActivity({
        id: `notif-${n.id}`,
        action: n.headline,
        detail: n.message,
        timestamp: n.createdAt,
        category: 'district',
      });
    } else if (n.type === 'moderation' && h.includes('article')) {
      if (h.includes('approved')) approvedTimestamps.push(n.createdAt);
      if (h.includes('rejected')) rejectedTimestamps.push(n.createdAt);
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

  const lastApprovedAt = latestTimestamp(approvedTimestamps);
  const lastRejectedAt = latestTimestamp(rejectedTimestamps);
  const lastReportReviewedAt = latestTimestamp(reportReviewedTimestamps);
  const lastActivityAt = latestTimestamp([
    ...activities.map((a) => a.timestamp),
    lastApprovedAt,
    lastRejectedAt,
    lastReportReviewedAt,
  ]);

  return {
    assignedDistrictIds,
    assignedDistrictNames,
    assignedDistrictsCount: assignedDistrictIds.length,
    totalArticlesReviewed,
    pendingReviews,
    approvedArticles,
    rejectedArticles,
    reportsOnArticles,
    unresolvedReports,
    resolvedReports,
    recentActivities,
    lastActivityAt,
    lastApprovedAt,
    lastRejectedAt,
    lastReportReviewedAt,
  };
}

/**
 * Computes Super Admin platform-management statistics and recorded timestamps
 * from actual store records. Never includes article submission metrics.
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
  const moderatedTimestamps: string[] = [];
  const reportReviewedTimestamps: string[] = [];
  const districtAssignmentTimestamps: string[] = [];

  const pushActivity = (entry: AdminActivityEntry) => {
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    activities.push(entry);
  };

  for (const a of articles) {
    if (a.removedByUserId === user.id || (a.status === 'removed' && a.removedByName === user.name)) {
      const ts = a.removedAt || a.submittedAt;
      if (a.removedAt) moderatedTimestamps.push(a.removedAt);
      pushActivity({
        id: `removed-${a.id}`,
        action: 'Removed article',
        detail: `${getDistrictName(a.districtId)} · ${a.title}`,
        timestamp: ts,
        category: 'moderation',
      });
    }
    if (a.isFeatured && a.featuredAt && a.featuredBy === user.name) {
      moderatedTimestamps.push(a.featuredAt);
      pushActivity({
        id: `featured-${a.id}`,
        action: 'Added article to Featured News',
        detail: `${getDistrictName(a.districtId)} · ${a.title}`,
        timestamp: a.featuredAt,
        category: 'moderation',
      });
    }
    if (a.isTopStory && a.topStoryAt && a.topStoryBy === user.name) {
      moderatedTimestamps.push(a.topStoryAt);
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
      if (r.reviewedAt) reportReviewedTimestamps.push(r.reviewedAt);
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
      action: breakingNews.isActive
        ? 'Updated active breaking news banner'
        : 'Updated breaking news banner',
      detail: breakingNews.headline || 'Breaking news alert updated',
      timestamp: breakingNews.updatedAt,
      category: 'breaking',
    });
  }

  for (const n of notifications) {
    if (isDistrictAssignmentHeadline(n.headline)) {
      districtAssignmentTimestamps.push(n.createdAt);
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

  const operationalIds = new Set(OPERATIONAL_DISTRICTS.map((d) => d.id));
  const assignedDistrictSet = new Set<string>();
  for (const u of users) {
    if (u.role !== 'district_admin') continue;
    for (const dId of u.assignedDistrictIds ?? []) {
      if (operationalIds.has(dId)) assignedDistrictSet.add(dId);
    }
  }

  const totalArticles = articles.filter((a) => a.status !== 'draft').length;
  const lastArticleModeratedAt = latestTimestamp(moderatedTimestamps);
  const lastReportReviewedAt = latestTimestamp(reportReviewedTimestamps);
  const lastDistrictAssignmentAt = latestTimestamp(districtAssignmentTimestamps);
  const lastActivityAt = latestTimestamp([
    ...activities.map((a) => a.timestamp),
    lastArticleModeratedAt,
    lastReportReviewedAt,
    lastDistrictAssignmentAt,
  ]);

  return {
    totalUsersManaged: users.length,
    totalArticles,
    assignedDistrictsCount: assignedDistrictSet.size,
    totalDistricts: totalOperationalDistricts,
    totalReports: reports.length,
    administrativeActivitiesCount: activities.length,
    recentActivities: activities.slice(0, recentLimit),
    lastActivityAt,
    lastArticleModeratedAt,
    lastReportReviewedAt,
    lastDistrictAssignmentAt,
  };
}
