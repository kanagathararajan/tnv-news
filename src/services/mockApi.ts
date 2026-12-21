import {
  ApiResult,
  AppNotification,
  Article,
  ArticleComment,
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
import { PLATFORM_CONFIG } from '../styles/theme';

const STORAGE_KEYS = {
  users: 'tnv_demo_users_v1',
  articles: 'tnv_demo_articles_v3',
  comments: 'tnv_demo_comments_v1',
  breaking: 'tnv_demo_breaking_v1',
  notifications: 'tnv_demo_notifications_v1',
  bookmarks: 'tnv_demo_bookmarks_v1',
  subscriptions: 'tnv_demo_subscriptions_v1',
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
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in sandboxed browsers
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
    return {
      success: true,
      data: {
        users: readJson<User[]>(STORAGE_KEYS.users, MOCK_USERS),
        articles: readJson<Article[]>(STORAGE_KEYS.articles, MOCK_ARTICLES),
        comments: readJson<ArticleComment[]>(STORAGE_KEYS.comments, MOCK_COMMENTS),
        breakingNews: readJson<BreakingNewsState>(
          STORAGE_KEYS.breaking,
          MOCK_INITIAL_BREAKING_NEWS,
        ),
        notifications: readJson<AppNotification[]>(
          STORAGE_KEYS.notifications,
          MOCK_INITIAL_NOTIFICATIONS,
        ),
        bookmarksByUser: readJson<Record<string, string[]>>(
          STORAGE_KEYS.bookmarks,
          defaultBookmarks,
        ),
        subscriptionsByUser: readJson<Record<string, SubscriptionPreference[]>>(
          STORAGE_KEYS.subscriptions,
          defaultSubs,
        ),
        currentUserId: localStorage.getItem(STORAGE_KEYS.sessionUserId),
      },
    };
  },

  persistUsers(users: User[]) {
    writeJson(STORAGE_KEYS.users, users);
  },

  persistArticles(articles: Article[]) {
    writeJson(STORAGE_KEYS.articles, articles);
  },

  persistComments(comments: ArticleComment[]) {
    writeJson(STORAGE_KEYS.comments, comments);
  },

  persistBreakingNews(breakingNews: BreakingNewsState) {
    writeJson(STORAGE_KEYS.breaking, breakingNews);
  },

  persistNotifications(notifications: AppNotification[]) {
    writeJson(STORAGE_KEYS.notifications, notifications);
  },

  persistBookmarks(bookmarksByUser: Record<string, string[]>) {
    writeJson(STORAGE_KEYS.bookmarks, bookmarksByUser);
  },

  persistSubscriptions(subscriptionsByUser: Record<string, SubscriptionPreference[]>) {
    writeJson(STORAGE_KEYS.subscriptions, subscriptionsByUser);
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
    const normalized = email.trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return {
        success: false,
        error: 'No demonstration account found for that email address.',
      };
    }
    if (found.password && found.password !== password) {
      return {
        success: false,
        error: 'Incorrect password. Demo accounts use Password123.',
      };
    }
    return { success: true, data: found };
  },

  async resetDemoData(): Promise<void> {
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key !== STORAGE_KEYS.theme) {
        localStorage.removeItem(key);
      }
    });
  },
};
