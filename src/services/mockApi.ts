import {
  ApiResult,
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  BreakingNewsState,
  SubscriptionPreference,
  User,
} from '../types';
import { MOCK_USERS } from '../mock/users';
import {
  MOCK_ARTICLES,
  MOCK_COMMENTS,
  MOCK_INITIAL_BREAKING_NEWS,
  MOCK_INITIAL_NOTIFICATIONS,
} from '../mock/articles';
import { MOCK_INITIAL_REPORTS } from '../mock/reports';
import { PLATFORM_CONFIG } from '../styles/theme';
import {
  LegacyUserInput,
  authenticateUserCredentials,
  canUserEditArticle,
  canUserManageAssignments,
  canUserModerateArticle,
  canUserWriteArticles,
  enforceExclusiveDistrictAssignments,
  migrateUserRecord,
  reconcileSeededDemoAuthorship,
} from '../utils/newsLogic';

const STORAGE_KEYS = {
  users: 'tnv_demo_users_v1',
  articles: 'tnv_demo_articles_v3',
  comments: 'tnv_demo_comments_v1',
  breaking: 'tnv_demo_breaking_v1',
  notifications: 'tnv_demo_notifications_v1',
  bookmarks: 'tnv_demo_bookmarks_v1',
  subscriptions: 'tnv_demo_subscriptions_v1',
  reports: 'tnv_demo_reports_v1',
  sessionUserId: 'tnv_demo_session_user_id_v1',
  theme: 'tnv_demo_theme_v1',
} as const;

function delay(ms: number = PLATFORM_CONFIG.mockNetworkDelayMs): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function readArray<T>(key: string, fallback: T[]): T[] {
  const value = readJson<unknown>(key, fallback);
  return Array.isArray(value) ? (value as T[]) : fallback;
}

function readRecord<T>(key: string, fallback: Record<string, T>): Record<string, T> {
  const value = readJson<unknown>(key, fallback);
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, T>)
    : fallback;
}

function readStringSafe(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export interface HydratedState {
  users: User[];
  articles: Article[];
  comments: ArticleComment[];
  breakingNews: BreakingNewsState;
  notifications: AppNotification[];
  bookmarksByUser: Record<string, string[]>;
  subscriptionsByUser: Record<string, SubscriptionPreference[]>;
  reports: ArticleReport[];
  currentUserId: string | null;
}

/**
 * Simulated REST API Service Layer.
 * Swap individual methods here with real `fetch('/api/...')` calls when the backend is ready.
 */
export const mockApi = {
  async hydrate(): Promise<ApiResult<HydratedState>> {
    await delay(120);
    const defaultSubs: Record<string, SubscriptionPreference[]> = {
      'user-reader-1': [
        { districtId: 'chennai', instantAlerts: true, dailyDigest: false },
        { districtId: 'madurai', instantAlerts: true, dailyDigest: true },
      ],
      'user-author-1': [
        { districtId: 'madurai', instantAlerts: true, dailyDigest: false },
      ],
    };
    const defaultBookmarks: Record<string, string[]> = {
      'user-reader-1': ['art-101', 'art-104'],
    };
    const rawUsers = readArray<LegacyUserInput>(STORAGE_KEYS.users, MOCK_USERS).filter(
      (u) => u && typeof u === 'object' && typeof u.id === 'string' && typeof u.email === 'string',
    );
    const safeRawUsers = rawUsers.length > 0 ? rawUsers : MOCK_USERS;
    const migratedUsers = safeRawUsers.map((u) => migrateUserRecord(u));
    const existingIds = new Set(migratedUsers.map((u) => u.id));
    // Safely append any missing Author records from MOCK_USERS without deleting or overwriting existing accounts
    const missingAuthors = MOCK_USERS.filter(
      (mu) => mu.role === 'volunteer_author' && !existingIds.has(mu.id),
    );
    const mergedUsers =
      missingAuthors.length > 0 ? [...migratedUsers, ...missingAuthors] : migratedUsers;
    // Strictly enforce one-to-many exclusive district ownership without deleting users
    const users = enforceExclusiveDistrictAssignments(mergedUsers);
    const exclusivityChanged = users.some(
      (u, idx) =>
        u.assignedDistrictIds.join(',') !== mergedUsers[idx].assignedDistrictIds.join(','),
    );

    // Safely migrate legacy articles that used the shared user-author-1 ID for distinct authors
    const authorIdByName = new Map(
      users
        .filter((u) => u.role === 'volunteer_author')
        .map((u) => [u.name.trim().toLowerCase(), u.id]),
    );
    const rawArticles = readArray<Article>(STORAGE_KEYS.articles, MOCK_ARTICLES).filter(
      (art) => art && typeof art === 'object' && typeof art.id === 'string',
    );
    const legacyMigratedArticles = rawArticles.map((art) => {
      const authorNameKey = typeof art.authorName === 'string' ? art.authorName.trim().toLowerCase() : '';
      const matchedId = authorNameKey ? authorIdByName.get(authorNameKey) : undefined;
      if (matchedId && matchedId !== art.authorId && art.authorId === 'user-author-1') {
        return { ...art, authorId: matchedId };
      }
      return art;
    });
    const authorshipReconciliation = reconcileSeededDemoAuthorship(
      legacyMigratedArticles,
      users,
    );
    const articles = authorshipReconciliation.articles;
    const legacyAuthorIdChanged = legacyMigratedArticles.some(
      (art, idx) => art.authorId !== rawArticles[idx]?.authorId,
    );

    // Persist migrated shape only when actual changes occurred (never reset localStorage)
    const usersChanged =
      missingAuthors.length > 0 ||
      exclusivityChanged ||
      safeRawUsers.some(
        (u) =>
          !Array.isArray(u.assignedDistrictIds) ||
          Boolean(u.hasAuthorPermission) ||
          'primaryDistrictId' in u ||
          'secondaryDistrictId' in u,
      );
    if (usersChanged) {
      writeJson(STORAGE_KEYS.users, users);
    }
    if (authorshipReconciliation.changed || legacyAuthorIdChanged) {
      writeJson(STORAGE_KEYS.articles, articles);
    }

    const rawBreaking = readJson<Partial<BreakingNewsState>>(
      STORAGE_KEYS.breaking,
      MOCK_INITIAL_BREAKING_NEWS,
    );
    const breakingNews: BreakingNewsState =
      rawBreaking && typeof rawBreaking === 'object' && typeof rawBreaking.isActive === 'boolean'
        ? {
            isActive: rawBreaking.isActive,
            headline: typeof rawBreaking.headline === 'string' ? rawBreaking.headline : '',
            articleId: typeof rawBreaking.articleId === 'string' ? rawBreaking.articleId : null,
            updatedAt:
              typeof rawBreaking.updatedAt === 'string'
                ? rawBreaking.updatedAt
                : MOCK_INITIAL_BREAKING_NEWS.updatedAt,
            updatedByName:
              typeof rawBreaking.updatedByName === 'string'
                ? rawBreaking.updatedByName
                : MOCK_INITIAL_BREAKING_NEWS.updatedByName,
          }
        : MOCK_INITIAL_BREAKING_NEWS;

    return {
      success: true,
      data: {
        users,
        articles,
        comments: readArray<ArticleComment>(STORAGE_KEYS.comments, MOCK_COMMENTS),
        breakingNews,
        notifications: readArray<AppNotification>(
          STORAGE_KEYS.notifications,
          MOCK_INITIAL_NOTIFICATIONS,
        ),
        bookmarksByUser: readRecord<string[]>(STORAGE_KEYS.bookmarks, defaultBookmarks),
        subscriptionsByUser: readRecord<SubscriptionPreference[]>(
          STORAGE_KEYS.subscriptions,
          defaultSubs,
        ),
        reports: readArray<ArticleReport>(STORAGE_KEYS.reports, MOCK_INITIAL_REPORTS),
        currentUserId: readStringSafe(STORAGE_KEYS.sessionUserId),
      },
    };
  },

  // Service-layer authorization guards (mirror server-side API middleware checks)
  authorizeArticleCreation(actor: User | null): ApiResult<true> {
    if (!actor) {
      return { success: false, error: 'Authentication required to create articles.' };
    }
    if (!canUserWriteArticles(actor)) {
      return {
        success: false,
        error: 'Forbidden: Only users with the Author role can write or submit articles.',
      };
    }
    return { success: true, data: true };
  },

  authorizeArticleEdit(
    actor: User | null,
    article: Pick<Article, 'authorId' | 'status'>,
  ): ApiResult<true> {
    if (!actor) {
      return { success: false, error: 'Authentication required to edit articles.' };
    }
    if (!canUserWriteArticles(actor)) {
      return {
        success: false,
        error: 'Forbidden: Only users with the Author role can edit articles.',
      };
    }
    if (!canUserEditArticle(actor, article)) {
      return {
        success: false,
        error: 'Forbidden: You can only edit your own unpublished submissions.',
      };
    }
    return { success: true, data: true };
  },

  authorizeArticleModeration(
    actor: User | null,
    article: Pick<Article, 'districtId' | 'authorId'> & { status?: Article['status'] },
  ): ApiResult<true> {
    if (!actor) {
      return { success: false, error: 'Authentication required to moderate articles.' };
    }
    if (article.status === 'draft') {
      return {
        success: false,
        error: 'Forbidden: Private author drafts cannot be moderated before submission.',
      };
    }
    if (article.authorId === actor.id) {
      return {
        success: false,
        error: 'Forbidden: Authors cannot approve or reject their own submissions.',
      };
    }
    if (!canUserModerateArticle(actor, article)) {
      return {
        success: false,
        error: 'Forbidden: You are not authorized to moderate articles for this district.',
      };
    }
    return { success: true, data: true };
  },

  authorizeSuperAdminAction(actor: User | null): ApiResult<true> {
    if (!actor || !canUserManageAssignments(actor)) {
      return {
        success: false,
        error: 'Forbidden: Super Admin authorization is required for this action.',
      };
    }
    return { success: true, data: true };
  },

  authorizeEditorialSelection(
    actor: User | null,
    article: Pick<Article, 'status'> | null | undefined,
  ): ApiResult<true> {
    const superCheck = this.authorizeSuperAdminAction(actor);
    if (!superCheck.success) return superCheck;
    if (!article) {
      return { success: false, error: 'Article could not be found.' };
    }
    if (article.status !== 'approved') {
      return {
        success: false,
        error: 'Only approved and published articles can be added to Featured News or Top Stories.',
      };
    }
    return { success: true, data: true };
  },

  authorizeDistrictAssignment(
    actor: User | null,
    targetUser: User | null | undefined,
  ): ApiResult<true> {
    const superCheck = this.authorizeSuperAdminAction(actor);
    if (!superCheck.success) return superCheck;
    if (!targetUser) {
      return { success: false, error: 'Selected District Admin account could not be found.' };
    }
    if (targetUser.role === 'super_admin') {
      return {
        success: false,
        error: 'Forbidden: Super Admin accounts cannot be assigned as District Admins.',
      };
    }
    if (targetUser.role !== 'district_admin') {
      return {
        success: false,
        error: 'Forbidden: Only existing District Admin accounts can be assigned districts. Account roles are fixed.',
      };
    }
    return { success: true, data: true };
  },

  persistUsers(users: User[]): boolean {
    return writeJson(STORAGE_KEYS.users, users);
  },

  persistArticles(articles: Article[]): boolean {
    return writeJson(STORAGE_KEYS.articles, articles);
  },

  persistComments(comments: ArticleComment[]) {
    writeJson(STORAGE_KEYS.comments, comments);
  },

  persistBreakingNews(breakingNews: BreakingNewsState) {
    writeJson(STORAGE_KEYS.breaking, breakingNews);
  },

  persistNotifications(notifications: AppNotification[]): boolean {
    return writeJson(STORAGE_KEYS.notifications, notifications);
  },

  persistBookmarks(bookmarksByUser: Record<string, string[]>) {
    writeJson(STORAGE_KEYS.bookmarks, bookmarksByUser);
  },

  persistSubscriptions(subscriptionsByUser: Record<string, SubscriptionPreference[]>) {
    writeJson(STORAGE_KEYS.subscriptions, subscriptionsByUser);
  },

  persistReports(reports: ArticleReport[]): boolean {
    return writeJson(STORAGE_KEYS.reports, reports);
  },

  persistSession(userId: string | null) {
    if (userId) {
      localStorage.setItem(STORAGE_KEYS.sessionUserId, userId);
    } else {
      localStorage.removeItem(STORAGE_KEYS.sessionUserId);
    }
  },

  loadTheme(): 'light' | 'dark' {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  },

  persistTheme(theme: 'light' | 'dark') {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  },

  async login(
    email: string,
    password: string,
    users: User[],
  ): Promise<ApiResult<User>> {
    await delay(260);
    const result = authenticateUserCredentials(email, password, users);
    if (!result.success || !result.user) {
      return {
        success: false,
        error: result.error ?? 'Invalid email address or password.',
      };
    }
    return { success: true, data: result.user };
  },

  async resetDemoData(): Promise<void> {
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key !== STORAGE_KEYS.theme) {
        localStorage.removeItem(key);
      }
    });
  },
};
