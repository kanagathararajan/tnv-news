import {
  ApiResult,
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  ArticleSubmissionPayload,
  BreakingNewsState,
  ReportReason,
  SubscriptionPreference,
  User,
} from '../types';

/**
 * Backend-agnostic data access & service contract for TNV News.
 *
 * Replace the local adapter (`mockApi.ts`) with an implementation backed by
 * your chosen backend technology and API transport without modifying UI components
 * or pure business-logic modules under `src/utils/`.
 */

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

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  preferredDistrictIds: string[];
}

export interface ProfileUpdatePayload {
  name: string;
  bio: string;
  preferredDistrictIds: string[];
}

export interface ReportSubmissionPayload {
  articleId: string;
  reason: ReportReason;
  explanation: string;
  anonymous: boolean;
}

export interface BreakingNewsUpdatePayload {
  isActive: boolean;
  headline: string;
  articleId: string | null;
}

export interface AuthServiceContract {
  login(credentials: LoginCredentials): Promise<ApiResult<User>>;
  register(payload: RegisterPayload): Promise<ApiResult<User>>;
  logout(): Promise<ApiResult<true>>;
  getCurrentSession(): Promise<ApiResult<User | null>>;
}

export interface UserServiceContract {
  listUsers(): Promise<ApiResult<User[]>>;
  updateProfile(userId: string, updates: ProfileUpdatePayload): Promise<ApiResult<User>>;
  assignDistricts(adminUserId: string, districtIds: string[]): Promise<ApiResult<User>>;
  reassignDistrict(districtId: string, newAdminUserId: string): Promise<ApiResult<true>>;
  unassignDistrict(districtId: string): Promise<ApiResult<true>>;
}

export interface ArticleServiceContract {
  listArticles(): Promise<ApiResult<Article[]>>;
  createArticle(
    payload: ArticleSubmissionPayload,
    options?: { saveAsDraft?: boolean },
  ): Promise<ApiResult<Article>>;
  updateArticle(
    articleId: string,
    payload: ArticleSubmissionPayload,
    options?: { saveAsDraft?: boolean },
  ): Promise<ApiResult<Article>>;
  approveArticle(articleId: string): Promise<ApiResult<Article>>;
  rejectArticle(articleId: string, reason: string): Promise<ApiResult<Article>>;
  removeArticle(articleId: string, deletionReason: string): Promise<ApiResult<Article>>;
  toggleLike(articleId: string): Promise<ApiResult<Article>>;
  toggleFeatured(articleId: string): Promise<ApiResult<Article>>;
  toggleTopStory(articleId: string): Promise<ApiResult<Article>>;
}

export interface CommentServiceContract {
  listComments(articleId?: string): Promise<ApiResult<ArticleComment[]>>;
  addComment(articleId: string, content: string): Promise<ApiResult<ArticleComment>>;
  addReply(commentId: string, content: string): Promise<ApiResult<ArticleComment>>;
}

export interface ReportServiceContract {
  listReports(): Promise<ApiResult<ArticleReport[]>>;
  submitReport(payload: ReportSubmissionPayload): Promise<ApiResult<ArticleReport>>;
  markUnderReview(reportId: string): Promise<ApiResult<ArticleReport>>;
  resolveReport(reportId: string, resolutionNote: string): Promise<ApiResult<ArticleReport>>;
  escalateReport(reportId: string, note: string): Promise<ApiResult<ArticleReport>>;
}

export interface NotificationServiceContract {
  listNotifications(userId: string): Promise<ApiResult<AppNotification[]>>;
  markRead(notificationId: string): Promise<ApiResult<true>>;
  markAllRead(userId: string): Promise<ApiResult<true>>;
}

export interface PreferenceServiceContract {
  getBookmarks(userId: string): Promise<ApiResult<string[]>>;
  toggleBookmark(userId: string, articleId: string): Promise<ApiResult<string[]>>;
  getSubscriptions(userId: string): Promise<ApiResult<SubscriptionPreference[]>>;
  setDistrictSubscription(
    userId: string,
    districtId: string,
    subscribed: boolean,
  ): Promise<ApiResult<SubscriptionPreference[]>>;
  updateSubscriptionPreference(
    userId: string,
    districtId: string,
    updates: Partial<Pick<SubscriptionPreference, 'instantAlerts' | 'dailyDigest'>>,
  ): Promise<ApiResult<SubscriptionPreference[]>>;
}

export interface BreakingNewsServiceContract {
  getBreakingNews(): Promise<ApiResult<BreakingNewsState>>;
  updateBreakingNews(payload: BreakingNewsUpdatePayload): Promise<ApiResult<BreakingNewsState>>;
}

/**
 * Composite contract grouping every domain service the frontend depends on.
 * Note: Frontend authorization checks exist strictly for UX and must always be
 * enforced server-side by the real backend.
 */
export interface TnvBackendServiceContract {
  auth: AuthServiceContract;
  users: UserServiceContract;
  articles: ArticleServiceContract;
  comments: CommentServiceContract;
  reports: ReportServiceContract;
  notifications: NotificationServiceContract;
  preferences: PreferenceServiceContract;
  breakingNews: BreakingNewsServiceContract;
}
