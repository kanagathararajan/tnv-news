import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  BreakingNewsState,
  District,
  NotificationType,
  SubscriptionPreference,
  User,
} from '../types';
import { ALL_NEWS_CATEGORY } from '../styles/theme';

/**
 * Pure business logic helpers decoupled from React UI components.
 * Easily unit-tested with `node:test`.
 */

export type SortOption = 'latest' | 'oldest' | 'shortest' | 'longest';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'latest', label: 'Latest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'shortest', label: 'Short Read' },
  { value: 'longest', label: 'Long Read' },
];

export const MONTH_OPTIONS = [
  { value: 'all', label: 'All Months' },
  { value: '0', label: 'January' },
  { value: '1', label: 'February' },
  { value: '2', label: 'March' },
  { value: '3', label: 'April' },
  { value: '4', label: 'May' },
  { value: '5', label: 'June' },
  { value: '6', label: 'July' },
  { value: '7', label: 'August' },
  { value: '8', label: 'September' },
  { value: '9', label: 'October' },
  { value: '10', label: 'November' },
  { value: '11', label: 'December' },
] as const;

export interface ArticleFilterCriteria {
  category?: string;
  month?: string; // 'all' or '0'..'11'
  year?: string; // 'all' or '2026'
  query?: string;
}

export function getArticleLikeCount(article: Article): number {
  return article.likesBaseCount + article.likedByUserIds.length;
}

export function getArticleCommentCount(
  articleId: string,
  comments: ArticleComment[],
): number {
  return comments
    .filter((c) => c.articleId === articleId)
    .reduce((total, c) => total + 1 + c.replies.length, 0);
}

/**
 * Calculates reading time consistently when an article has no valid preset reading time.
 * Uses 200 words per minute baseline across summary + body paragraphs.
 */
export function getEstimatedReadTime(article: Pick<Article, 'readTimeMinutes' | 'content' | 'summary'>): number {
  if (Number.isFinite(article.readTimeMinutes) && article.readTimeMinutes > 0) {
    return Math.round(article.readTimeMinutes);
  }
  const combined = `${article.summary ?? ''} ${(article.content ?? []).join(' ')}`.trim();
  if (!combined) return 1;
  const wordCount = combined.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export const ROLLING_24H_MS = 24 * 60 * 60 * 1000;

export function dedupeArticlesById<T extends Pick<Article, 'id'>>(articles: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const article of articles) {
    if (!article || typeof article.id !== 'string') continue;
    if (seen.has(article.id)) continue;
    seen.add(article.id);
    result.push(article);
  }
  return result;
}

function getTimestampOrNull(isoDate: string | null | undefined): number | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const ts = new Date(isoDate).getTime();
  return Number.isNaN(ts) ? null : ts;
}

function comparePublishedDesc(
  a: Pick<Article, 'id' | 'publishedAt'>,
  b: Pick<Article, 'id' | 'publishedAt'>,
): number {
  const aTs = getTimestampOrNull(a.publishedAt);
  const bTs = getTimestampOrNull(b.publishedAt);
  if (aTs === null && bTs === null) return a.id.localeCompare(b.id);
  if (aTs === null) return 1;
  if (bTs === null) return -1;
  if (bTs !== aTs) return bTs - aTs;
  return a.id.localeCompare(b.id);
}

function comparePublishedAsc(
  a: Pick<Article, 'id' | 'publishedAt'>,
  b: Pick<Article, 'id' | 'publishedAt'>,
): number {
  const aTs = getTimestampOrNull(a.publishedAt);
  const bTs = getTimestampOrNull(b.publishedAt);
  if (aTs === null && bTs === null) return a.id.localeCompare(b.id);
  if (aTs === null) return 1;
  if (bTs === null) return -1;
  if (aTs !== bTs) return aTs - bTs;
  return a.id.localeCompare(b.id);
}

const kolkataYearMonthFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'numeric',
});

/**
 * Extracts calendar year and 0-indexed month (0=Jan .. 11=Dec) in IST (Asia/Kolkata).
 * Returns null for missing or invalid date strings.
 */
export function getKolkataYearMonth(
  isoDate: string | null | undefined,
): { year: number; month: number } | null {
  const ts = getTimestampOrNull(isoDate);
  if (ts === null) return null;
  const parts = kolkataYearMonthFormatter.formatToParts(new Date(ts));
  const yearPart = parts.find((p) => p.type === 'year')?.value;
  const monthPart = parts.find((p) => p.type === 'month')?.value;
  if (!yearPart || !monthPart) return null;
  const year = Number(yearPart);
  const month = Number(monthPart) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  return { year, month };
}

function normalizeCategoryKey(category: string): string {
  const lower = category.trim().toLowerCase();
  if (lower === 'disaster & relief' || lower === 'natural disasters') {
    return 'natural disasters';
  }
  return lower;
}

function getCategorySearchText(category: string): string {
  const lower = category.trim().toLowerCase();
  if (lower === 'natural disasters') {
    return 'natural disasters disaster & relief';
  }
  return lower;
}

export function isWithinLast24Hours(
  isoDate: string | null | undefined,
  now: Date = new Date(),
): boolean {
  const ts = getTimestampOrNull(isoDate);
  const nowMs = now.getTime();
  if (ts === null || Number.isNaN(nowMs)) return false;
  return ts <= nowMs && nowMs - ts <= ROLLING_24H_MS;
}

export function getRecentLikeCount(
  article: Pick<Article, 'likeEvents'>,
  now: Date = new Date(),
): number {
  if (!Array.isArray(article.likeEvents)) return 0;
  const seenUsers = new Set<string>();
  let count = 0;
  for (const evt of article.likeEvents) {
    if (!evt || typeof evt.likedAt !== 'string') continue;
    if (!isWithinLast24Hours(evt.likedAt, now)) continue;
    const uid =
      typeof evt.userId === 'string' && evt.userId.trim()
        ? evt.userId.trim()
        : null;
    if (uid) {
      if (seenUsers.has(uid)) continue;
      seenUsers.add(uid);
    }
    count += 1;
  }
  return count;
}

export function getFeaturedArticles(articles: Article[]): Article[] {
  return dedupeArticlesById(
    articles.filter((a) => a.status === 'approved' && a.isFeatured),
  );
}

export function getTopStories(articles: Article[]): Article[] {
  return sortArticlesByLatest(
    dedupeArticlesById(
      articles.filter((a) => a.status === 'approved' && a.isTopStory),
    ),
  );
}

export interface TrendingArticleResult extends Article {
  recentLikeCount: number;
  commentCount: number;
}

/**
 * Automatically ranks approved articles strictly by active likes received within
 * the rolling previous 24 hours (highest first). Comments, views, bookmarks,
 * and lifetime likes never affect inclusion or ranking. Tie-breaker: most
 * recently published article first (invalid timestamps last), then article ID.
 */
export function getTrendingArticles(
  articles: Article[],
  now: Date = new Date(),
  comments: ArticleComment[] = [],
): TrendingArticleResult[] {
  return dedupeArticlesById(articles.filter((a) => a.status === 'approved'))
    .map((a) => ({
      ...a,
      recentLikeCount: getRecentLikeCount(a, now),
      commentCount: getArticleCommentCount(a.id, comments),
    }))
    .filter((a) => a.recentLikeCount > 0)
    .sort((a, b) => {
      if (b.recentLikeCount !== a.recentLikeCount) {
        return b.recentLikeCount - a.recentLikeCount;
      }
      return comparePublishedDesc(a, b);
    });
}

/**
 * Returns only approved articles whose actual publication timestamp (publishedAt)
 * falls within the rolling previous 24 hours, newest published first.
 */
export function getLatestDispatches(
  articles: Article[],
  now: Date = new Date(),
): Article[] {
  return sortArticlesByLatest(
    dedupeArticlesById(
      articles.filter(
        (a) => a.status === 'approved' && isWithinLast24Hours(a.publishedAt, now),
      ),
    ),
  );
}

export function sortArticlesByLatest(articles: Article[]): Article[] {
  return dedupeArticlesById(articles).sort(comparePublishedDesc);
}

export function sortArticles(articles: Article[], sortBy: SortOption): Article[] {
  const copy = dedupeArticlesById(articles);
  switch (sortBy) {
    case 'oldest':
      return copy.sort(comparePublishedAsc);
    case 'shortest':
      return copy.sort((a, b) => {
        const diff = getEstimatedReadTime(a) - getEstimatedReadTime(b);
        if (diff !== 0) return diff;
        return comparePublishedDesc(a, b);
      });
    case 'longest':
      return copy.sort((a, b) => {
        const diff = getEstimatedReadTime(b) - getEstimatedReadTime(a);
        if (diff !== 0) return diff;
        return comparePublishedDesc(a, b);
      });
    case 'latest':
    default:
      return sortArticlesByLatest(copy);
  }
}

export function filterArticles(
  articles: Article[],
  criteria: ArticleFilterCriteria,
  resolveDistrictName?: (districtId: string) => string,
): Article[] {
  const { category, month = 'all', year = 'all', query = '' } = criteria;
  const normalizedQuery = query.trim().toLowerCase();
  const hasCategoryFilter = Boolean(category && category !== ALL_NEWS_CATEGORY);
  const targetCategoryKey = hasCategoryFilter ? normalizeCategoryKey(category!) : '';

  return dedupeArticlesById(articles).filter((article) => {
    if (
      hasCategoryFilter &&
      normalizeCategoryKey(article.category ?? '') !== targetCategoryKey
    ) {
      return false;
    }

    if (month !== 'all' || year !== 'all') {
      const ym = getKolkataYearMonth(article.publishedAt);
      if (!ym) return false;
      if (year !== 'all' && ym.year.toString() !== year) {
        return false;
      }
      if (month !== 'all' && ym.month.toString() !== month) {
        return false;
      }
    }

    if (normalizedQuery) {
      const distName = resolveDistrictName
        ? resolveDistrictName(article.districtId).toLowerCase()
        : '';
      const matched =
        (article.title ?? '').toLowerCase().includes(normalizedQuery) ||
        (article.summary ?? '').toLowerCase().includes(normalizedQuery) ||
        (article.authorName ?? '').toLowerCase().includes(normalizedQuery) ||
        getCategorySearchText(article.category ?? '').includes(normalizedQuery) ||
        distName.includes(normalizedQuery);
      if (!matched) return false;
    }

    return true;
  });
}

export function getAvailableYears(articles: Article[]): string[] {
  const years = new Set<string>();
  articles.forEach((a) => {
    const ym = getKolkataYearMonth(a.publishedAt);
    if (ym) {
      years.add(ym.year.toString());
    }
  });
  return Array.from(years).sort((a, b) => Number(b) - Number(a));
}

/**
 * Safely migrates legacy user records (primaryDistrictId / secondaryDistrictId)
 * into the unified assignedDistrictIds array without deleting any account data.
 */
export type LegacyUserInput = Omit<User, 'assignedDistrictIds'> & {
  assignedDistrictIds?: string[];
  primaryDistrictId?: string | null;
  secondaryDistrictId?: string | null;
};

export function migrateUserRecord(raw: LegacyUserInput): User {
  const uniqueIds = new Set<string>();
  if (Array.isArray(raw.assignedDistrictIds)) {
    for (const id of raw.assignedDistrictIds) {
      if (typeof id === 'string' && id.trim()) uniqueIds.add(id.trim());
    }
  }
  if (typeof raw.primaryDistrictId === 'string' && raw.primaryDistrictId.trim()) {
    uniqueIds.add(raw.primaryDistrictId.trim());
  }
  if (typeof raw.secondaryDistrictId === 'string' && raw.secondaryDistrictId.trim()) {
    uniqueIds.add(raw.secondaryDistrictId.trim());
  }
  const {
    primaryDistrictId: _p,
    secondaryDistrictId: _s,
    ...rest
  } = raw;
  return {
    ...rest,
    assignedDistrictIds: Array.from(uniqueIds),
    hasAuthorPermission: false,
  };
}

export function getUserAssignedDistrictIds(user: User | null): string[] {
  if (!user || !Array.isArray(user.assignedDistrictIds)) return [];
  return Array.from(new Set(user.assignedDistrictIds.filter(Boolean)));
}

/**
 * Strict role separation: ONLY users with the Author role (volunteer_author)
 * can create, write, edit, or submit articles. Readers, District Admins, and
 * Super Admins can never hold overlapping Author writing permissions.
 */
export function canUserWriteArticles(user: User | null): boolean {
  return user?.role === 'volunteer_author';
}

export function canUserSubmitArticle(user: User | null): boolean {
  return canUserWriteArticles(user);
}

/**
 * Authors can edit only their own unpublished, non-removed submissions.
 */
export function canUserEditArticle(
  user: User | null,
  article: Pick<Article, 'authorId' | 'status'>,
): boolean {
  if (!user || !canUserWriteArticles(user)) return false;
  return (
    article.authorId === user.id &&
    article.status !== 'approved' &&
    article.status !== 'removed'
  );
}

export function canUserApproveDistrict(
  user: User | null,
  districtId: string,
): boolean {
  if (!user || !districtId) return false;
  if (user.role === 'super_admin') return true;
  if (user.role === 'district_admin') {
    return getUserAssignedDistrictIds(user).includes(districtId);
  }
  return false;
}

/**
 * Prevents authors from approving their own submissions and enforces
 * assigned-district access for District Admins. Removed or draft articles
 * cannot be approved/rejected through normal moderation.
 */
export function canUserModerateArticle(
  user: User | null,
  article: Pick<Article, 'districtId' | 'authorId'> & { status?: Article['status'] },
): boolean {
  if (!user) return false;
  if (article.status === 'draft' || article.status === 'removed') return false;
  if (article.authorId === user.id) return false;
  return canUserApproveDistrict(user, article.districtId);
}

/**
 * Determines whether a user may soft-delete / remove an article from public view:
 * - Super Admin may remove articles from any district.
 * - District Admin may remove non-draft, non-removed articles belonging strictly
 *   to their assigned districts.
 * - Readers and Authors cannot remove articles.
 */
export function canUserRemoveArticle(
  user: User | null,
  article: Pick<Article, 'districtId' | 'status'> | null | undefined,
): boolean {
  if (!user || !article) return false;
  if (article.status === 'draft' || article.status === 'removed') return false;
  if (user.role === 'super_admin') return true;
  if (user.role === 'district_admin') {
    return getUserAssignedDistrictIds(user).includes(article.districtId);
  }
  return false;
}

export function canUserManageAssignments(user: User | null): boolean {
  return user?.role === 'super_admin';
}

export interface AssignmentConflict {
  districtId: string;
  currentAdminId: string;
  currentAdminName: string;
}

export interface AssignmentValidationResult {
  valid: boolean;
  error?: string;
  normalizedDistrictIds?: string[];
  conflicts?: AssignmentConflict[];
}

/**
 * Returns a map of districtId -> assigned District Admin (strict 1-to-many ownership).
 */
export function getDistrictAdminMap(users: User[]): Map<string, User> {
  const map = new Map<string, User>();
  for (const user of users) {
    if (user.role !== 'district_admin') continue;
    for (const districtId of getUserAssignedDistrictIds(user)) {
      if (!map.has(districtId)) {
        map.set(districtId, user);
      }
    }
  }
  return map;
}

/**
 * Returns the single District Admin assigned to a district, or null if unassigned.
 */
export function getAssignedAdminForDistrict(
  users: User[],
  districtId: string,
): User | null {
  if (!districtId) return null;
  for (const user of users) {
    if (user.role === 'district_admin' && getUserAssignedDistrictIds(user).includes(districtId)) {
      return user;
    }
  }
  return null;
}

/**
 * Safely reconciles any legacy overlapping assignments so every district
 * belongs to at most one District Admin (first owner kept). Never deletes users.
 */
export function enforceExclusiveDistrictAssignments(users: User[]): User[] {
  const claimed = new Set<string>();
  return users.map((user) => {
    if (user.role !== 'district_admin') return user;
    const uniqueOwned: string[] = [];
    for (const districtId of getUserAssignedDistrictIds(user)) {
      if (!claimed.has(districtId)) {
        claimed.add(districtId);
        uniqueOwned.push(districtId);
      }
    }
    const existing = getUserAssignedDistrictIds(user);
    if (
      existing.length === uniqueOwned.length &&
      existing.every((id, i) => id === uniqueOwned[i])
    ) {
      return user;
    }
    return {
      ...user,
      assignedDistrictIds: uniqueOwned,
    };
  });
}

/**
 * Validates that an email address is non-empty and unique across all four roles.
 */
export function validateUniqueEmail(
  email: string,
  users: User[],
  excludeUserId?: string,
): { valid: boolean; normalizedEmail: string; error?: string } {
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  if (!normalizedEmail) {
    return { valid: false, normalizedEmail, error: 'Please enter a valid email address.' };
  }
  const duplicate = users.some(
    (u) => u.id !== excludeUserId && u.email.trim().toLowerCase() === normalizedEmail,
  );
  if (duplicate) {
    return {
      valid: false,
      normalizedEmail,
      error: 'An account with this email already exists.',
    };
  }
  return { valid: true, normalizedEmail };
}

/**
 * Enforces TNV strict one-to-many district assignment rules:
 * - Target user must exist and already hold the fixed district_admin role.
 * - One District Admin may manage multiple districts.
 * - Each district can belong to ONLY ONE District Admin at a time.
 * - Districts already assigned to another admin are rejected as conflicts.
 * - A district may remain unassigned until assigned by Super Admin.
 */
export function validateDistrictAssignment(
  users: User[],
  adminUserId: string,
  assignedDistrictIds: string[],
  validDistrictIds?: string[],
): AssignmentValidationResult {
  const targetUser = users.find((u) => u.id === adminUserId);
  if (!targetUser) {
    return { valid: false, error: 'Selected user account could not be found.' };
  }
  if (targetUser.role === 'super_admin') {
    return {
      valid: false,
      error: 'Super Admin accounts cannot be assigned as District Admins.',
    };
  }
  if (targetUser.role !== 'district_admin') {
    return {
      valid: false,
      error: 'Only existing District Admin accounts can be assigned districts.',
    };
  }
  const normalized = Array.from(
    new Set(
      (assignedDistrictIds ?? [])
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );
  if (normalized.length === 0) {
    return {
      valid: false,
      error: 'Select at least one assigned district for this admin.',
    };
  }
  if (validDistrictIds && validDistrictIds.length > 0) {
    const allowed = new Set(validDistrictIds);
    const invalid = normalized.find((id) => !allowed.has(id));
    if (invalid) {
      return {
        valid: false,
        error: `District "${invalid}" is not a valid operational district.`,
      };
    }
  }

  // Strictly block assigning any district already managed by another District Admin
  const conflicts: AssignmentConflict[] = [];
  for (const districtId of normalized) {
    const owner = getAssignedAdminForDistrict(users, districtId);
    if (owner && owner.id !== adminUserId) {
      conflicts.push({
        districtId,
        currentAdminId: owner.id,
        currentAdminName: owner.name,
      });
    }
  }
  if (conflicts.length > 0) {
    const first = conflicts[0];
    return {
      valid: false,
      conflicts,
      error: `District "${first.districtId}" is already assigned to ${first.currentAdminName}. Remove the existing assignment first.`,
    };
  }

  return { valid: true, normalizedDistrictIds: normalized };
}

export interface DistrictTransferValidationResult {
  valid: boolean;
  error?: string;
  previousAdmin?: User | null;
  targetUser?: User;
  districtId?: string;
}

/**
 * Validates assigning an unassigned district to an existing District Admin:
 * - District ID must be non-empty and in validDistrictIds (when provided).
 * - Target user must exist and already hold the fixed district_admin role.
 * - District must be unassigned first before assigning to another District Admin.
 */
export function validateDistrictTransfer(
  users: User[],
  districtId: string,
  targetAdminUserId: string,
  validDistrictIds?: string[],
): DistrictTransferValidationResult {
  const normalizedDistrictId = (districtId ?? '').trim();
  if (!normalizedDistrictId) {
    return { valid: false, error: 'Select a valid operational district to assign.' };
  }
  if (validDistrictIds && validDistrictIds.length > 0) {
    if (!validDistrictIds.includes(normalizedDistrictId)) {
      return {
        valid: false,
        error: `District "${normalizedDistrictId}" is not a valid operational district.`,
      };
    }
  }
  const targetUser = users.find((u) => u.id === targetAdminUserId);
  if (!targetUser) {
    return { valid: false, error: 'Selected admin could not be found.' };
  }
  if (targetUser.role === 'super_admin') {
    return {
      valid: false,
      error: 'Super Admin accounts cannot be assigned as District Admins.',
    };
  }
  if (targetUser.role !== 'district_admin') {
    return {
      valid: false,
      error: 'Only existing District Admin accounts can be assigned districts.',
    };
  }
  const previousAdmin = getAssignedAdminForDistrict(users, normalizedDistrictId);
  if (previousAdmin) {
    if (previousAdmin.id === targetAdminUserId) {
      return {
        valid: false,
        error: `${targetUser.name} is already assigned to this district.`,
      };
    }
    return {
      valid: false,
      error: `This district is currently assigned to ${previousAdmin.name}. Remove the existing assignment before assigning it to another District Admin.`,
    };
  }
  return {
    valid: true,
    districtId: normalizedDistrictId,
    previousAdmin: null,
    targetUser,
  };
}

/**
 * Account roles are fixed and immutable across all four roles.
 * Retained strictly as a defensive no-op so direct calls cannot mutate roles.
 */
export function applyUserRoleChange(
  users: User[],
  _userId: string,
  _nextRole: User['role'],
): User[] {
  return users;
}

export const KNOWN_INVALID_DEMO_AUTHOR_FIXES: Readonly<
  Record<
    string,
    {
      invalidAuthorId: string;
      authorId: string;
      authorName: string;
      authorDesignation: string;
    }
  >
> = {
  'art-107': {
    invalidAuthorId: 'user-super-admin',
    authorId: 'user-author-4',
    authorName: 'Lakshmi Venkatesh',
    authorDesignation: 'Central Zone Correspondent',
  },
  'art-109': {
    invalidAuthorId: 'user-super-admin',
    authorId: 'user-author-8',
    authorName: 'Kavitha Ramesh',
    authorDesignation: 'North Zone Reporter',
  },
};

export interface AuthorshipReconciliationResult {
  articles: Article[];
  changed: boolean;
  reconciledIds: string[];
  conflicts: Array<{
    articleId: string;
    title: string;
    authorId: string;
    authorRole: User['role'] | 'unknown';
  }>;
}

/**
 * Reconciles only the confirmed invalid seeded demo articles (art-107 and art-109)
 * stored in legacy localStorage records without touching content, status, timestamps,
 * engagement, moderation history, or resetting storage.
 * Any other non-Author-authored article is left untouched and reported in `conflicts`
 * so legitimate historical authorship is never silently reassigned.
 */
export function reconcileSeededDemoAuthorship(
  articles: Article[],
  users: User[],
): AuthorshipReconciliationResult {
  const userById = new Map<string, User>(users.map((u) => [u.id, u]));
  const reconciledIds: string[] = [];
  const conflicts: AuthorshipReconciliationResult['conflicts'] = [];

  const nextArticles = articles.map((art) => {
    const fix = KNOWN_INVALID_DEMO_AUTHOR_FIXES[art.id];
    if (
      fix &&
      art.isFictionalDemo === true &&
      art.authorId === fix.invalidAuthorId
    ) {
      const replacementAuthor = userById.get(fix.authorId);
      if (replacementAuthor && replacementAuthor.role === 'volunteer_author') {
        reconciledIds.push(art.id);
        return {
          ...art,
          authorId: replacementAuthor.id,
          authorName: replacementAuthor.name,
          authorDesignation: fix.authorDesignation,
        };
      }
    }

    const existingOwner = userById.get(art.authorId);
    if (!existingOwner || existingOwner.role !== 'volunteer_author') {
      conflicts.push({
        articleId: art.id,
        title: art.title,
        authorId: art.authorId,
        authorRole: existingOwner ? existingOwner.role : 'unknown',
      });
    }
    return art;
  });

  return {
    articles: nextArticles,
    changed: reconciledIds.length > 0,
    reconciledIds,
    conflicts,
  };
}

export interface ArticleCreationInput {
  title: string;
  summary: string;
  content: string;
  coverImage: string;
  imageCaption: string;
  districtId: string;
  category: Article['category'];
}

/**
 * Constructs a new Article record strictly from the authenticated Author account.
 * Rejects non-Author actors and ignores any manually injected authorship, status,
 * editorial selection, or engagement fields.
 */
export function buildAuthenticatedArticleRecord(
  actor: User | null,
  rawPayload: ArticleCreationInput,
  options?: { saveAsDraft?: boolean; nowIso?: string; id?: string },
): Article | null {
  if (!actor || !canUserWriteArticles(actor)) {
    return null;
  }
  const isDraft = Boolean(options?.saveAsDraft);
  const nowIso = options?.nowIso ?? new Date().toISOString();
  const contentText = typeof rawPayload.content === 'string' ? rawPayload.content : '';
  const summaryText = typeof rawPayload.summary === 'string' ? rawPayload.summary : '';
  const titleText = typeof rawPayload.title === 'string' ? rawPayload.title : '';
  const captionText = typeof rawPayload.imageCaption === 'string' ? rawPayload.imageCaption : '';

  const paragraphs = contentText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    id: options?.id ?? `art-${Date.now()}`,
    title: titleText.trim(),
    summary: summaryText.trim() || (paragraphs[0] ?? '').slice(0, 165),
    content: paragraphs.length > 0 ? paragraphs : [contentText.trim()],
    coverImage: rawPayload.coverImage,
    imageCaption: captionText.trim() || `Submitted by ${actor.name}`,
    districtId: rawPayload.districtId,
    category: rawPayload.category,
    authorId: actor.id,
    authorName: actor.name,
    authorDesignation: 'Author',
    publishedAt: nowIso,
    submittedAt: nowIso,
    readTimeMinutes: Math.max(2, Math.ceil(contentText.split(/\s+/).length / 180)),
    status: isDraft ? 'draft' : 'pending',
    isFeatured: false,
    isTopStory: false,
    likedByUserIds: [],
    likeEvents: [],
    likesBaseCount: 0,
    isFictionalDemo: true,
  };
}

/**
 * Assigns an unassigned district to an existing District Admin without modifying
 * any user's fixed role or overwriting another admin's existing assignment.
 * To move a district to another admin, remove the existing assignment first.
 */
export function transferDistrictAssignment(
  users: User[],
  districtId: string,
  targetAdminUserId: string,
): User[] {
  const targetUser = users.find((u) => u.id === targetAdminUserId);
  if (!targetUser || targetUser.role !== 'district_admin') {
    return users;
  }
  const currentOwner = getAssignedAdminForDistrict(users, districtId);
  if (currentOwner) {
    return users;
  }
  const updated = users.map((u) => {
    if (u.id !== targetAdminUserId) return u;
    const current = getUserAssignedDistrictIds(u);
    const next = current.includes(districtId) ? current : [...current, districtId];
    return {
      ...u,
      assignedDistrictIds: next,
      hasAuthorPermission: false,
    };
  });
  return enforceExclusiveDistrictAssignments(updated);
}

export interface DistrictCoverageRow {
  districtId: string;
  districtName: string;
  region: District['region'];
  assignedAdmin: User | null;
  status: 'assigned' | 'unassigned';
  pendingArticlesCount: number;
  unresolvedReportsCount: number;
}

/**
 * Builds per-district administrative coverage metrics for Super Admin oversight.
 * Excludes private author drafts from pending review counts.
 */
export function getDistrictCoverageSummary(
  districts: District[],
  users: User[],
  articles: Article[],
  reports: ArticleReport[],
): DistrictCoverageRow[] {
  const adminMap = getDistrictAdminMap(users);
  return districts
    .filter((d) => !d.isGeneral)
    .map((d) => {
      const assignedAdmin = adminMap.get(d.id) ?? null;
      const pendingArticlesCount = articles.filter(
        (a) => a.districtId === d.id && a.status === 'pending',
      ).length;
      const unresolvedReportsCount = reports.filter(
        (r) => r.districtId === d.id && r.status !== 'resolved',
      ).length;
      return {
        districtId: d.id,
        districtName: d.name,
        region: d.region,
        assignedAdmin,
        status: assignedAdmin ? 'assigned' : 'unassigned',
        pendingArticlesCount,
        unresolvedReportsCount,
      };
    });
}

/**
 * Sorts districts for administrative assignment oversight:
 * 1. Unassigned districts with unresolved Reader Reports (highest report count first).
 * 2. Unassigned districts with pending moderation articles (highest pending count first).
 * 3. Other unassigned districts (alphabetical).
 * 4. Assigned districts (alphabetical).
 */
export function sortDistrictCoverageByPriority(
  rows: DistrictCoverageRow[],
): DistrictCoverageRow[] {
  const rank = (row: DistrictCoverageRow): number => {
    if (row.status === 'unassigned' && row.unresolvedReportsCount > 0) return 0;
    if (row.status === 'unassigned' && row.pendingArticlesCount > 0) return 1;
    if (row.status === 'unassigned') return 2;
    return 3;
  };
  return [...rows].sort((a, b) => {
    const rankDiff = rank(a) - rank(b);
    if (rankDiff !== 0) return rankDiff;
    if (rank(a) === 0) {
      if (b.unresolvedReportsCount !== a.unresolvedReportsCount) {
        return b.unresolvedReportsCount - a.unresolvedReportsCount;
      }
      if (b.pendingArticlesCount !== a.pendingArticlesCount) {
        return b.pendingArticlesCount - a.pendingArticlesCount;
      }
    } else if (rank(a) === 1) {
      if (b.pendingArticlesCount !== a.pendingArticlesCount) {
        return b.pendingArticlesCount - a.pendingArticlesCount;
      }
    }
    return a.districtName.localeCompare(b.districtName);
  });
}

export interface DistrictAssignmentSummary {
  totalDistricts: number;
  assignedDistricts: number;
  unassignedDistricts: number;
  unassignedWithReports: DistrictCoverageRow[];
  unassignedWithPendingModeration: DistrictCoverageRow[];
  otherUnassigned: DistrictCoverageRow[];
  unassignedIssueRows: DistrictCoverageRow[];
  prioritizedRows: DistrictCoverageRow[];
}

/**
 * Computes dynamic district assignment statistics and prioritized unassigned tiers.
 * Always enforces: unassignedDistricts = totalDistricts - assignedDistricts.
 */
export function getDistrictAssignmentSummary(
  rows: DistrictCoverageRow[],
): DistrictAssignmentSummary {
  const prioritizedRows = sortDistrictCoverageByPriority(rows);
  const totalDistricts = rows.length;
  const assignedDistricts = rows.filter((r) => r.status === 'assigned').length;
  const unassignedDistricts = totalDistricts - assignedDistricts;
  const unassignedRows = prioritizedRows.filter((r) => r.status === 'unassigned');
  const unassignedWithReports = unassignedRows.filter((r) => r.unresolvedReportsCount > 0);
  const unassignedWithPendingModeration = unassignedRows.filter(
    (r) => r.unresolvedReportsCount === 0 && r.pendingArticlesCount > 0,
  );
  const otherUnassigned = unassignedRows.filter(
    (r) => r.unresolvedReportsCount === 0 && r.pendingArticlesCount === 0,
  );
  return {
    totalDistricts,
    assignedDistricts,
    unassignedDistricts,
    unassignedWithReports,
    unassignedWithPendingModeration,
    otherUnassigned,
    unassignedIssueRows: [...unassignedWithReports, ...unassignedWithPendingModeration],
    prioritizedRows,
  };
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoDate: string): string {
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return '';
  const diffMin = Math.max(0, Math.round((now - then) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${diffHr === 1 ? 'hour' : 'hours'} ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 7) return `${diffDay} ${diffDay === 1 ? 'day' : 'days'} ago`;
  return formatShortDate(isoDate);
}

export function formatKolkataDate(
  date: Date = new Date(),
  compact = false,
): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: compact ? 'short' : 'long',
    month: compact ? 'short' : 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const PASSWORD_REQUIREMENT_ERROR =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character.';

export interface PasswordCheckItem {
  id: 'length' | 'uppercase' | 'lowercase' | 'number' | 'special';
  label: string;
  met: boolean;
}

export function getPasswordChecks(password: string): PasswordCheckItem[] {
  const value = typeof password === 'string' ? password : '';
  return [
    { id: 'length', label: 'At least 8 characters', met: value.length >= 8 },
    { id: 'uppercase', label: 'At least one uppercase letter (A–Z)', met: /[A-Z]/.test(value) },
    { id: 'lowercase', label: 'At least one lowercase letter (a–z)', met: /[a-z]/.test(value) },
    { id: 'number', label: 'At least one number (0–9)', met: /[0-9]/.test(value) },
    {
      id: 'special',
      label: 'At least one special character (e.g. @, #, $, %, &, !)',
      met: /[^A-Za-z0-9\s]/.test(value),
    },
  ];
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  checks: PasswordCheckItem[];
  error?: string;
} {
  const checks = getPasswordChecks(password);
  const valid = checks.every((item) => item.met);
  return valid
    ? { valid: true, checks }
    : { valid: false, checks, error: PASSWORD_REQUIREMENT_ERROR };
}

export const GENERIC_LOGIN_ERROR = 'Invalid email address or password.';

/**
 * Determines whether a visitor or signed-in user may view an article.
 * - Visitors and readers may view only approved published articles.
 * - Authors may preview their own unpublished articles.
 * - District Admins may preview non-draft articles in their assigned districts.
 * - Super Admins may preview all articles.
 */
export function canUserViewArticle(
  user: User | null,
  article: Pick<Article, 'authorId' | 'districtId' | 'status'> | null | undefined,
): boolean {
  if (!article) return false;
  if (article.status === 'approved') return true;
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (article.status === 'removed') return false;
  if (user.role === 'volunteer_author' && article.authorId === user.id) return true;
  if (
    user.role === 'district_admin' &&
    article.status !== 'draft' &&
    getUserAssignedDistrictIds(user).includes(article.districtId)
  ) {
    return true;
  }
  return false;
}

/**
 * Validates whether a user may engage with or report an article.
 * Only existing approved published articles allow likes, bookmarks, comments, replies, and reports.
 */
export function validateArticleEngagement(
  user: User | null,
  article: Pick<Article, 'status'> | null | undefined,
  actionLabel: string,
): { valid: boolean; requiresAuth?: boolean; error?: string } {
  if (!user) {
    return {
      valid: false,
      requiresAuth: true,
      error: `Please sign in to ${actionLabel}.`,
    };
  }
  if (!article) {
    return {
      valid: false,
      error: 'The selected article could not be found.',
    };
  }
  if (article.status !== 'approved') {
    return {
      valid: false,
      error: `You can only ${actionLabel} on approved published articles.`,
    };
  }
  return { valid: true };
}

/**
 * Fail-closed credential check for the simulated demo authentication flow.
 * Rejects missing, empty, or mismatched passwords and unknown emails with a generic error.
 * Note: Client-side comparison is for prototype demonstration only and must be replaced by
 * server-side hashed password verification (e.g., Argon2id/bcrypt) in production.
 */
export function authenticateUserCredentials(
  email: string,
  password: string,
  users: User[],
): { success: boolean; user?: User; error?: string } {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalized || typeof password !== 'string' || password.length === 0) {
    return { success: false, error: GENERIC_LOGIN_ERROR };
  }
  const found = users.find((u) => u.email.trim().toLowerCase() === normalized);
  if (
    !found ||
    typeof found.password !== 'string' ||
    found.password.length === 0 ||
    found.password !== password
  ) {
    return { success: false, error: GENERIC_LOGIN_ERROR };
  }
  return { success: true, user: found };
}

/**
 * Returns the breaking news article ONLY when Breaking News is active
 * AND the explicitly referenced article exists with status === 'approved'.
 * Never falls back to other articles marked isLiveUpdate.
 */
export function getAuthorizedBreakingNewsArticle(
  breakingNews: BreakingNewsState | null | undefined,
  articles: Article[],
): Article | null {
  if (!breakingNews || !breakingNews.isActive) return null;
  if (!breakingNews.articleId || !breakingNews.articleId.trim()) return null;
  const match = articles.find((a) => a.id === breakingNews.articleId);
  if (!match || match.status !== 'approved') return null;
  return match;
}

const VALID_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'published',
  'submission',
  'moderation',
  'report',
  'escalation',
];

/**
 * Resolves a notification's explicit type discriminator, falling back to
 * legacy id/headline inference for backward compatibility with existing
 * localStorage notification records.
 */
export function inferNotificationType(
  n: Pick<AppNotification, 'type' | 'id' | 'headline'>,
): NotificationType {
  if (n.type && VALID_NOTIFICATION_TYPES.includes(n.type)) {
    return n.type;
  }
  const id = n.id ?? '';
  const headline = n.headline ?? '';
  if (id.startsWith('notif-esc-') || /^escalated report:/i.test(headline)) {
    return 'escalation';
  }
  if (
    id.startsWith('notif-rpt-') ||
    /^(reader report|unassigned district report):/i.test(headline)
  ) {
    return 'report';
  }
  if (
    id.startsWith('notif-mod-') ||
    /^(article approved|article rejected|article removed)/i.test(headline)
  ) {
    return 'moderation';
  }
  if (
    id.startsWith('notif-sub-') ||
    id.startsWith('notif-unassigned-') ||
    /^(new submission|pending assignment|resubmitted|reassigned submission|district reassigned|new district assigned)/i.test(headline)
  ) {
    return 'submission';
  }
  return 'published';
}

/**
 * Filters notifications visible to the signed-in user:
 * - Instant district publication alerts obey the user's `instantAlerts` preference.
 * - Targeted moderation, submission, report, and escalation alerts are never suppressed
 *   by district subscription preferences.
 */
export function getVisibleNotificationsForUser(
  user: User | null,
  notifications: AppNotification[],
  subscriptions: SubscriptionPreference[],
): AppNotification[] {
  if (!user) return [];
  const subsByDistrict = new Map(subscriptions.map((s) => [s.districtId, s]));
  return notifications.filter((n) => {
    const type = inferNotificationType(n);
    if (type === 'published') {
      const sub = subsByDistrict.get(n.districtId);
      if (!sub || !sub.instantAlerts) return false;
      return n.userId === user.id || n.userId === '*';
    }
    return n.userId === user.id;
  });
}

/**
 * Type-aware notification deduplication so submission alerts never block
 * subsequent publication alerts for the same article, while preventing genuine
 * duplicates for the same notification event.
 */
export function isDuplicateNotification(
  existing: AppNotification[],
  candidate: {
    userId: string;
    articleId: string;
    districtId: string;
    type: NotificationType;
    eventKey?: string;
  },
): boolean {
  return existing.some((n) => {
    if (inferNotificationType(n) !== candidate.type) return false;
    if (n.articleId !== candidate.articleId) return false;
    const recipientMatches =
      n.userId === candidate.userId ||
      (candidate.type === 'published' && n.userId === '*');
    if (!recipientMatches) return false;
    if (candidate.eventKey) {
      return n.eventKey === candidate.eventKey;
    }
    return n.districtId === candidate.districtId;
  });
}

/**
 * Resolves the appropriate existing destination route for a notification based
 * on its type and the signed-in user's role.
 */
export function getNotificationRoute(
  n: Pick<AppNotification, 'type' | 'id' | 'headline' | 'articleId'>,
  user: User | null,
): string {
  const type = inferNotificationType(n);
  switch (type) {
    case 'published':
      return `/article/${n.articleId}`;
    case 'submission':
      if (/^district reassigned$/i.test((n.headline ?? '').trim())) {
        return user?.role === 'super_admin' ? '/superadmin?tab=assignments' : '/admin';
      }
      if (/^new district assigned$/i.test((n.headline ?? '').trim())) {
        return user?.role === 'super_admin'
          ? '/superadmin?tab=assignments'
          : '/admin?view=reviews&status=pending';
      }
      return user?.role === 'super_admin'
        ? '/superadmin?tab=articles&status=pending'
        : '/admin?view=reviews&status=pending';
    case 'moderation':
      return '/author/submissions?view=articles';
    case 'report':
      return user?.role === 'super_admin'
        ? '/superadmin?tab=reports'
        : '/admin?view=reports';
    case 'escalation':
      return user?.role === 'super_admin'
        ? '/superadmin?tab=reports'
        : '/admin?view=reports';
  }
}

export const MAX_COVER_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export function validateCoverImageFile(file: { type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  if (!(SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a PNG, JPEG, or WebP image file.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image file is empty. Please choose another image.',
    };
  }
  if (file.size > MAX_COVER_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Cover image must be 2 MB or smaller. Please choose a smaller image.',
    };
  }
  return { valid: true };
}


