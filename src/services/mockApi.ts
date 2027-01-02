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
import type { HydratedState } from './apiContract';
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
} from '../utils/newsLogic';

export type { HydratedState };

/**
 * Neutral storage keys used by the local frontend adapter until a real backend is connected.
 * These keys start empty and never seed predefined demo records.
 */
export const STORAGE_KEYS = {
  users: 'tnv_users_v1',
  articles: 'tnv_articles_v1',
  comments: 'tnv_comments_v1',
  breaking: 'tnv_breaking_v1',
  notifications: 'tnv_notifications_v1',
  bookmarks: 'tnv_bookmarks_v1',
  subscriptions: 'tnv_subscriptions_v1',
  reports: 'tnv_reports_v1',
  sessionUserId: 'tnv_session_user_id_v1',
  theme: 'tnv_theme_v1',
} as const;

/**
 * Legacy demonstration storage keys removed automatically on hydration
 * so stale demo records never repopulate the app. Unrelated browser storage is untouched.
 */
export const LEGACY_DEMO_STORAGE_KEYS = [
  'tnv_demo_users_v1',
  'tnv_demo_articles_v3',
  'tnv_demo_comments_v1',
  'tnv_demo_breaking_v1',
  'tnv_demo_notifications_v1',
  'tnv_demo_bookmarks_v1',
  'tnv_demo_subscriptions_v1',
  'tnv_demo_reports_v1',
  'tnv_demo_session_user_id_v1',
] as const;

const LEGACY_DEMO_THEME_KEY = 'tnv_demo_theme_v1';

const EMPTY_BREAKING_NEWS: BreakingNewsState = {
  isActive: false,
  headline: '',
  articleId: null,
  updatedAt: '',
  updatedByName: '',
};

/**
 * Removes legacy demonstration data keys from localStorage while preserving
 * unrelated browser storage and migrating the user's light/dark theme preference.
 */
export function cleanupLegacyDemoStorage(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    for (const key of LEGACY_DEMO_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
    const legacyTheme = localStorage.getItem(LEGACY_DEMO_THEME_KEY);
    if (legacyTheme !== null) {
      if (localStorage.getItem(STORAGE_KEYS.theme) === null && (legacyTheme === 'dark' || legacyTheme === 'light')) {
        localStorage.setItem(STORAGE_KEYS.theme, legacyTheme);
      }
      localStorage.removeItem(LEGACY_DEMO_THEME_KEY);
    }
  } catch {
    // Ignore storage access errors (private browsing / restricted storage environments)
  }
}

function delay(ms: number = PLATFORM_CONFIG.mockNetworkDelayMs): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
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
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Local Storage Adapter Layer.
 *
 * All demonstration seeds and automatic repopulation logic have been removed.
 * A fresh session starts with empty collections and no authenticated user.
 * Replace individual methods with real backend service calls matching
 * `src/services/apiContract.ts` during backend integration.
 */
export const mockApi = {
  async hydrate(): Promise<ApiResult<HydratedState>> {
    cleanupLegacyDemoStorage();
    await delay(0);

    const rawUsers = readArray<LegacyUserInput>(STORAGE_KEYS.users, []).filter(
      (u) => u && typeof u === 'object' && typeof u.id === 'string' && typeof u.email === 'string',
    );
    const migratedUsers = rawUsers.map((u) => migrateUserRecord(u));
    const users = enforceExclusiveDistrictAssignments(migratedUsers);

    const exclusivityChanged = users.some(
      (u, idx) =>
        u.assignedDistrictIds.join(',') !== migratedUsers[idx].assignedDistrictIds.join(','),
    );
    if (exclusivityChanged) {
      writeJson(STORAGE_KEYS.users, users);
    }

    const articles = readArray<Article>(STORAGE_KEYS.articles, []).filter(
      (art) => art && typeof art === 'object' && typeof art.id === 'string',
    );

    const rawBreaking = readJson<Partial<BreakingNewsState>>(
      STORAGE_KEYS.breaking,
      EMPTY_BREAKING_NEWS,
    );
    const breakingNews: BreakingNewsState =
      rawBreaking && typeof rawBreaking === 'object' && typeof rawBreaking.isActive === 'boolean'
        ? {
            isActive: rawBreaking.isActive,
            headline: typeof rawBreaking.headline === 'string' ? rawBreaking.headline : '',
            articleId: typeof rawBreaking.articleId === 'string' ? rawBreaking.articleId : null,
            updatedAt: typeof rawBreaking.updatedAt === 'string' ? rawBreaking.updatedAt : '',
            updatedByName:
              typeof rawBreaking.updatedByName === 'string' ? rawBreaking.updatedByName : '',
          }
        : EMPTY_BREAKING_NEWS;

    // Never keep a dangling session pointer for a removed or missing account.
    const storedSessionId = readStringSafe(STORAGE_KEYS.sessionUserId);
    const currentUserId =
      storedSessionId && users.some((u) => u.id === storedSessionId) ? storedSessionId : null;
    if (storedSessionId && !currentUserId) {
      try {
        localStorage.removeItem(STORAGE_KEYS.sessionUserId);
      } catch {
        // Ignore storage access errors
      }
    }

    return {
      success: true,
      data: {
        users,
        articles,
        comments: readArray<ArticleComment>(STORAGE_KEYS.comments, []),
        breakingNews,
        notifications: readArray<AppNotification>(STORAGE_KEYS.notifications, []),
        bookmarksByUser: readRecord<string[]>(STORAGE_KEYS.bookmarks, {}),
        subscriptionsByUser: readRecord<SubscriptionPreference[]>(STORAGE_KEYS.subscriptions, {}),
        reports: readArray<ArticleReport>(STORAGE_KEYS.reports, []),
        currentUserId,
      },
    };
  },

  // UX-level authorization guards (must be enforced server-side in production)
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
    try {
      if (typeof localStorage === 'undefined') return;
      if (userId) {
        localStorage.setItem(STORAGE_KEYS.sessionUserId, userId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.sessionUserId);
      }
    } catch {
      // Ignore storage access errors
    }
  },

  loadTheme(): 'light' | 'dark' {
    try {
      if (typeof localStorage === 'undefined') return 'light';
      cleanupLegacyDemoStorage();
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  },

  persistTheme(theme: 'light' | 'dark') {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignore storage access errors
    }
  },

  /**
   * Local adapter login check against registered accounts in browser storage.
   * Replace with server-side credential verification and secure session management
   * before production deployment.
   */
  async login(
    email: string,
    password: string,
    users: User[],
  ): Promise<ApiResult<User>> {
    await delay(120);
    const result = authenticateUserCredentials(email, password, users);
    if (!result.success || !result.user) {
      return {
        success: false,
        error: result.error ?? 'Invalid email address or password.',
      };
    }
    return { success: true, data: result.user };
  },

  /**
   * Clears TNV News local records and legacy demo keys without affecting unrelated
   * browser storage or the user's selected theme.
   */
  async clearLocalData(): Promise<void> {
    try {
      if (typeof localStorage === 'undefined') return;
      cleanupLegacyDemoStorage();
      Object.values(STORAGE_KEYS).forEach((key) => {
        if (key !== STORAGE_KEYS.theme) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore storage access errors
    }
  },
};
