import {
  Article,
  ArticleReport,
  ReportReason,
  ReportStatus,
  User,
} from '../types';
import {
  canUserApproveDistrict,
  canUserWriteArticles,
  getInitials,
  getUserAssignedDistrictIds,
} from './newsLogic';

/**
 * Pure business logic helpers for Reader Reports, District Routing,
 * Report Moderation, and District Contributor summaries.
 * Unit-tested with `node:test`.
 */

export const REPORT_REASONS: readonly ReportReason[] = [
  'False or inaccurate information',
  'Misleading headline or content',
  'Inappropriate content',
  'Incorrect facts or statistics',
  'Copyright concerns',
  'Duplicate news',
  'Other',
] as const;

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  new: 'New',
  under_review: 'Under Review',
  resolved: 'Resolved',
  escalated: 'Escalated',
};

const REPORT_PRIORITY_ORDER: Record<ReportStatus, number> = {
  new: 0,
  under_review: 1,
  escalated: 2,
  resolved: 3,
};

const AVATAR_PALETTE = [
  '#064B2F',
  '#14532D',
  '#1E4E3D',
  '#2B5B33',
  '#0F4C3A',
  '#1F5D4A',
];

export const REPORT_RATE_LIMIT_MAX = 5;
export const REPORT_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
export const REPORT_EXPLANATION_MAX_LEN = 1000;

export function getAssignedDistrictIds(user: User | null): string[] {
  return getUserAssignedDistrictIds(user);
}

/**
 * Determines whether an administrator can view reports routed to a given district.
 * All assigned districts have identical administrative permissions.
 */
export function canAdminViewReport(
  user: User | null,
  report: Pick<ArticleReport, 'districtId'>,
): boolean {
  return canUserApproveDistrict(user, report.districtId);
}

/**
 * Determines whether an administrator can change report status, resolve, or escalate
 * reports in a district. All assigned districts carry equal moderation permissions.
 */
export function canAdminActOnReport(
  user: User | null,
  districtId: string,
): boolean {
  return canUserApproveDistrict(user, districtId);
}

/**
 * Sorts reports so New and Unresolved complaints always appear first,
 * ordered newest-first within each status priority group.
 */
export function sortReportsByPriority(reports: ArticleReport[]): ArticleReport[] {
  return [...reports].sort((a, b) => {
    const priorityDiff =
      REPORT_PRIORITY_ORDER[a.status] - REPORT_PRIORITY_ORDER[b.status];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
  });
}

export type ReportSortDirection = 'latest' | 'oldest';

/**
 * Sorts reports strictly by submission date (newest-first or oldest-first).
 */
export function sortReportsByDate(
  reports: ArticleReport[],
  direction: ReportSortDirection = 'latest',
): ArticleReport[] {
  return [...reports].sort((a, b) => {
    const diff =
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    return direction === 'latest' ? diff : -diff;
  });
}

/**
 * Returns the N most recently submitted reports, ordered newest first.
 */
export function getLatestReports(
  reports: ArticleReport[],
  limit = 3,
): ArticleReport[] {
  if (limit <= 0) return [];
  return sortReportsByDate(reports, 'latest').slice(0, limit);
}

/**
 * Formats an ISO submission timestamp into a concise human-readable relative label.
 */
export function formatRelativeTime(
  isoString: string,
  now: Date = new Date(),
): string {
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Unknown';
  const diffMs = now.getTime() - ts;
  if (diffMs < 60 * 1000) return 'Just now';
  const mins = Math.floor(diffMs / (60 * 1000));
  if (mins < 60) return `${mins} ${mins === 1 ? 'min' : 'mins'} ago`;
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
}

export interface ReportFilterOptions {
  query?: string;
  districtId?: string;
  reason?: ReportReason | 'all';
  status?: ReportStatus | 'all';
  sortDirection?: ReportSortDirection;
  page?: number;
  pageSize?: number;
}

export interface PaginatedReportsResult {
  items: ArticleReport[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
}

/**
 * Filters, sorts, and paginates reader reports for the dedicated Reports page.
 */
export function filterAndPaginateReports(
  reports: ArticleReport[],
  options: ReportFilterOptions = {},
): PaginatedReportsResult {
  const {
    query = '',
    districtId = 'all',
    reason = 'all',
    status = 'all',
    sortDirection = 'latest',
    page = 1,
    pageSize = 6,
  } = options;

  const q = query.trim().toLowerCase();
  const filtered = reports.filter((r) => {
    if (districtId !== 'all' && r.districtId !== districtId) return false;
    if (reason !== 'all' && r.reason !== reason) return false;
    if (status !== 'all' && r.status !== status) return false;
    if (q) {
      const hay = `${r.articleTitle} ${r.articleId} ${r.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = sortReportsByDate(filtered, sortDirection);
  const safeSize = Math.max(1, pageSize);
  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;

  return {
    items: sorted.slice(start, start + safeSize),
    totalItems,
    totalPages,
    currentPage,
  };
}

export interface ReportMetrics {
  total: number;
  newCount: number;
  underReviewCount: number;
  resolvedCount: number;
  escalatedCount: number;
}

export function getReportMetrics(reports: ArticleReport[]): ReportMetrics {
  let newCount = 0;
  let underReviewCount = 0;
  let resolvedCount = 0;
  let escalatedCount = 0;
  for (const r of reports) {
    if (r.status === 'new') newCount += 1;
    else if (r.status === 'under_review') underReviewCount += 1;
    else if (r.status === 'resolved') resolvedCount += 1;
    else if (r.status === 'escalated') escalatedCount += 1;
  }
  return {
    total: reports.length,
    newCount,
    underReviewCount,
    resolvedCount,
    escalatedCount,
  };
}

export interface ReportValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Prevents duplicate active reports and abusive burst submissions from the same reader.
 */
export function validateReportSubmission(
  existingReports: ArticleReport[],
  articleId: string,
  reporterUserId: string,
  reason: ReportReason | '',
  explanation: string,
  now: Date = new Date(),
): ReportValidationResult {
  if (!articleId.trim()) {
    return { valid: false, error: 'Article reference is missing.' };
  }
  if (!reporterUserId.trim()) {
    return { valid: false, error: 'Please sign in before submitting a report.' };
  }
  if (!reason || !REPORT_REASONS.includes(reason)) {
    return { valid: false, error: 'Please select a valid reason for reporting this article.' };
  }

  const trimmed = explanation.trim();
  if (trimmed.length > REPORT_EXPLANATION_MAX_LEN) {
    return {
      valid: false,
      error: `Explanation must be ${REPORT_EXPLANATION_MAX_LEN} characters or fewer.`,
    };
  }
  if (reason === 'Other' && trimmed.length < 10) {
    return {
      valid: false,
      error: 'Please provide at least 10 characters explaining your concern when selecting "Other".',
    };
  }

  const duplicateActive = existingReports.some(
    (r) =>
      r.articleId === articleId &&
      r.reporterUserId === reporterUserId &&
      r.status !== 'resolved',
  );
  if (duplicateActive) {
    return {
      valid: false,
      error: 'You already have an active report submitted for this article. Our editorial team is reviewing it.',
    };
  }

  const nowMs = now.getTime();
  const recentByUser = existingReports.filter((r) => {
    if (r.reporterUserId !== reporterUserId) return false;
    const ts = new Date(r.submittedAt).getTime();
    return !Number.isNaN(ts) && nowMs - ts <= REPORT_RATE_LIMIT_WINDOW_MS;
  });

  if (recentByUser.length >= REPORT_RATE_LIMIT_MAX) {
    return {
      valid: false,
      error: 'You have reached the hourly limit for submitting reports. Please try again later.',
    };
  }

  return { valid: true };
}

/**
 * Masks email addresses to respect reader privacy rules inside moderation views.
 */
export function maskReporterEmail(email: string, anonymous: boolean): string {
  if (anonymous) return 'Hidden for privacy';
  const parts = email.split('@');
  if (parts.length !== 2) return 'Verified reader';
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] ?? '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(4, Math.max(2, local.length - 2)))}@${domain}`;
}

export function getDisplayReporterName(
  report: Pick<ArticleReport, 'reporterName' | 'reporterIsAnonymous'>,
  includeRealIdentity: boolean,
): string {
  if (report.reporterIsAnonymous || !includeRealIdentity) {
    return 'Anonymous Reader (Verified)';
  }
  return report.reporterName;
}

export interface DistrictContributorSummary {
  userId: string;
  key: string;
  name: string;
  email: string;
  initials: string;
  avatarColor: string;
  avatarUrl?: string;
  designation: string;
  districtIds: string[];
  totalSubmissions: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  latestSubmittedAt: string | null;
  articles: Article[];
}

function hashColor(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum = (sum + seed.charCodeAt(i) * (i + 1)) % AVATAR_PALETTE.length;
  }
  return AVATAR_PALETTE[sum];
}

/**
 * Computes Author Contributions strictly for users holding the Author role
 * based solely on their actual submitted (non-draft, non-removed) articles
 * within allowedDistrictIds. Authors are never associated with fixed district
 * assignments. Excludes Readers, District Admins, and Super Admins.
 * Deduplicates multi-district authors by user ID and contributed districts by ID.
 */
export function getDistrictContributors(
  articles: Article[],
  users: User[],
  allowedDistrictIds: string[],
): DistrictContributorSummary[] {
  const allowedSet = new Set(allowedDistrictIds);
  if (allowedSet.size === 0) return [];

  // Only include authorized Author accounts
  const authorUsers = users.filter((u) => canUserWriteArticles(u));
  const authorById = new Map<string, User>(authorUsers.map((u) => [u.id, u]));
  const authorByName = new Map<string, User>(
    authorUsers.map((u) => [u.name.trim().toLowerCase(), u]),
  );

  const summaryMap = new Map<string, DistrictContributorSummary>();

  const ensureEntry = (author: User): DistrictContributorSummary => {
    const existing = summaryMap.get(author.id);
    if (existing) return existing;
    const entry: DistrictContributorSummary = {
      userId: author.id,
      key: author.id,
      name: author.name,
      email: author.email,
      initials: author.avatarInitials || getInitials(author.name),
      avatarColor: author.avatarColor || hashColor(author.name),
      avatarUrl: author.avatarUrl,
      designation: 'Author',
      districtIds: [],
      totalSubmissions: 0,
      approvedCount: 0,
      pendingCount: 0,
      rejectedCount: 0,
      latestSubmittedAt: null,
      articles: [],
    };
    summaryMap.set(author.id, entry);
    return entry;
  };

  // Aggregate strictly submitted articles within allowedDistrictIds for authorized Authors only
  for (const art of articles) {
    if (art.status === 'draft' || art.status === 'removed') continue;
    if (!allowedSet.has(art.districtId)) continue;

    // Prevent non-author users' IDs from pulling in mismatched articles if name belongs to another user
    const matchedUserById = users.find((u) => u.id === art.authorId);
    if (matchedUserById && !canUserWriteArticles(matchedUserById)) continue;

    // Match strictly by authorId first, then exact author name fallback ONLY within Author users
    const author =
      authorById.get(art.authorId) ??
      authorByName.get(art.authorName.trim().toLowerCase());
    if (!author) continue;

    const entry = ensureEntry(author);
    if (art.authorDesignation && entry.designation === 'Author') {
      entry.designation = art.authorDesignation;
    }
    entry.totalSubmissions += 1;
    if (art.status === 'approved') entry.approvedCount += 1;
    else if (art.status === 'pending') entry.pendingCount += 1;
    else if (art.status === 'rejected') entry.rejectedCount += 1;

    if (!entry.districtIds.includes(art.districtId)) {
      entry.districtIds.push(art.districtId);
    }
    const artTs = new Date(art.submittedAt).getTime();
    const latestTs = entry.latestSubmittedAt
      ? new Date(entry.latestSubmittedAt).getTime()
      : Number.NEGATIVE_INFINITY;
    if (!Number.isNaN(artTs) && artTs > latestTs) {
      entry.latestSubmittedAt = art.submittedAt;
    }
    entry.articles.push(art);
  }

  return Array.from(summaryMap.values()).sort((a, b) => {
    if (b.pendingCount !== a.pendingCount) return b.pendingCount - a.pendingCount;
    if (b.totalSubmissions !== a.totalSubmissions) {
      return b.totalSubmissions - a.totalSubmissions;
    }
    return a.name.localeCompare(b.name);
  });
}
