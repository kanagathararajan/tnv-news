import { Article, ArticleComment, User } from '../types';
import { ALL_NEWS_CATEGORY } from '../styles/theme';

/**
 * Pure business logic helpers decoupled from React UI components.
 * Easily unit-tested with `node:test`.
 */

export type SortOption = 'latest' | 'oldest' | 'shortest' | 'longest';

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'latest', label: 'Latest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'shortest', label: 'Shortest Read' },
  { value: 'longest', label: 'Longest Read' },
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

export function isWithinLast24Hours(
  isoDate: string,
  now: Date = new Date(),
): boolean {
  const ts = new Date(isoDate).getTime();
  const nowMs = now.getTime();
  if (Number.isNaN(ts) || Number.isNaN(nowMs)) return false;
  return ts <= nowMs && nowMs - ts <= ROLLING_24H_MS;
}

export function getRecentLikeCount(
  article: Pick<Article, 'likeEvents'>,
  now: Date = new Date(),
): number {
  if (!Array.isArray(article.likeEvents)) return 0;
  return article.likeEvents.filter((evt) => isWithinLast24Hours(evt.likedAt, now)).length;
}

export function getFeaturedArticles(articles: Article[]): Article[] {
  return articles.filter((a) => a.status === 'approved' && a.isFeatured);
}

export function getTopStories(articles: Article[]): Article[] {
  return sortArticlesByLatest(
    articles.filter((a) => a.status === 'approved' && a.isTopStory),
  );
}

export interface TrendingArticleResult extends Article {
  recentLikeCount: number;
}

/**
 * Automatically ranks approved articles solely by active likes received within
 * the rolling previous 24 hours. Excludes articles with zero recent likes.
 * Tie-breaker: most recently published article first.
 */
export function getTrendingArticles(
  articles: Article[],
  now: Date = new Date(),
): TrendingArticleResult[] {
  return articles
    .filter((a) => a.status === 'approved')
    .map((a) => ({
      ...a,
      recentLikeCount: getRecentLikeCount(a, now),
    }))
    .filter((a) => a.recentLikeCount > 0)
    .sort((a, b) => {
      if (b.recentLikeCount !== a.recentLikeCount) {
        return b.recentLikeCount - a.recentLikeCount;
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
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
    articles.filter(
      (a) => a.status === 'approved' && isWithinLast24Hours(a.publishedAt, now),
    ),
  );
}

export function sortArticlesByLatest(articles: Article[]): Article[] {
  return [...articles].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

export function sortArticles(articles: Article[], sortBy: SortOption): Article[] {
  const copy = [...articles];
  switch (sortBy) {
    case 'oldest':
      return copy.sort(
        (a, b) =>
          new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime(),
      );
    case 'shortest':
      return copy.sort((a, b) => {
        const diff = getEstimatedReadTime(a) - getEstimatedReadTime(b);
        if (diff !== 0) return diff;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
    case 'longest':
      return copy.sort((a, b) => {
        const diff = getEstimatedReadTime(b) - getEstimatedReadTime(a);
        if (diff !== 0) return diff;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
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

  return articles.filter((article) => {
    if (category && category !== ALL_NEWS_CATEGORY && article.category !== category) {
      return false;
    }

    if (month !== 'all' || year !== 'all') {
      const pubDate = new Date(article.publishedAt);
      if (Number.isNaN(pubDate.getTime())) return false;
      if (year !== 'all' && pubDate.getUTCFullYear().toString() !== year) {
        return false;
      }
      if (month !== 'all' && pubDate.getUTCMonth().toString() !== month) {
        return false;
      }
    }

    if (normalizedQuery) {
      const distName = resolveDistrictName ? resolveDistrictName(article.districtId).toLowerCase() : '';
      const matched =
        article.title.toLowerCase().includes(normalizedQuery) ||
        article.summary.toLowerCase().includes(normalizedQuery) ||
        article.authorName.toLowerCase().includes(normalizedQuery) ||
        article.category.toLowerCase().includes(normalizedQuery) ||
        distName.includes(normalizedQuery);
      if (!matched) return false;
    }

    return true;
  });
}

export function getAvailableYears(articles: Article[]): string[] {
  const years = new Set<string>();
  articles.forEach((a) => {
    const d = new Date(a.publishedAt);
    if (!Number.isNaN(d.getTime())) {
      years.add(d.getUTCFullYear().toString());
    }
  });
  return Array.from(years).sort((a, b) => Number(b) - Number(a));
}

export function canUserApproveDistrict(
  user: User | null,
  districtId: string,
): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (user.role === 'district_admin') {
    return user.primaryDistrictId === districtId;
  }
  return false;
}

export function canUserSuperviseDistrict(
  user: User | null,
  districtId: string,
): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  if (user.role === 'district_admin') {
    return (
      user.primaryDistrictId === districtId ||
      user.secondaryDistrictId === districtId
    );
  }
  return false;
}

export function canUserSubmitArticle(
  user: User | null,
  allowReadersToSubmit: boolean,
): boolean {
  if (!user) return false;
  if (
    user.role === 'volunteer_author' ||
    user.role === 'district_admin' ||
    user.role === 'super_admin'
  ) {
    return true;
  }
  return allowReadersToSubmit && user.role === 'reader';
}

export interface AssignmentValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Enforces TNV district assignment rules:
 * 1. Primary and secondary district cannot be identical.
 * 2. A district can have only ONE designated primary District Admin.
 */
export function validateDistrictAssignment(
  users: User[],
  adminUserId: string,
  primaryDistrictId: string,
  secondaryDistrictId: string | null,
): AssignmentValidationResult {
  if (!primaryDistrictId) {
    return { valid: false, error: 'Please select a primary district.' };
  }
  if (secondaryDistrictId && secondaryDistrictId === primaryDistrictId) {
    return {
      valid: false,
      error: 'Primary and secondary districts must be different.',
    };
  }
  const existingPrimaryOwner = users.find(
    (u) =>
      u.id !== adminUserId &&
      u.role === 'district_admin' &&
      u.primaryDistrictId === primaryDistrictId,
  );
  if (existingPrimaryOwner) {
    return {
      valid: false,
      error: `${existingPrimaryOwner.name} is already assigned as the primary admin for this district. Each district can have only one primary administrator.`,
    };
  }
  return { valid: true };
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoDate: string): string {
  const now = new Date('2026-12-21T06:00:00Z').getTime();
  const then = new Date(isoDate).getTime();
  if (Number.isNaN(then)) return '';
  const diffMin = Math.max(0, Math.round((now - then) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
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
