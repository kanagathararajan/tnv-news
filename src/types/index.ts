/**
 * Core domain types for TNV News (Tamil Nadu Volunteers).
 * These interfaces mirror the proposed frontend-to-backend REST API contract
 * so mock services can later be replaced by a real API without UI refactors.
 */

export type UserRole =
  | 'reader'
  | 'volunteer_author'
  | 'district_admin'
  | 'super_admin';

export type ArticleStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'removed';

export interface District {
  id: string;
  name: string;
  slug: string;
  region: 'North' | 'West' | 'Central' | 'Delta' | 'South' | 'Statewide';
  isGeneral?: boolean;
  description: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  /** Legacy frontend-only field; real authentication must be verified strictly server-side and never returned to the client. */
  password?: string;
  role: UserRole;
  avatarInitials: string;
  avatarColor: string;
  avatarUrl?: string;
  preferredDistrictIds: string[];
  assignedDistrictIds: string[];
  /** Optional explicit grant allowing a Super Admin account to write/submit articles. */
  hasAuthorPermission?: boolean;
  bio?: string;
  joinedAt: string;
  /** @deprecated Legacy demo metadata retained solely for type compatibility. */
  isDemoAccount?: boolean;
  /** @deprecated Legacy demo metadata retained solely for type compatibility. */
  demoLabel?: string;
}

export interface CommentReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
  replies: CommentReply[];
}

export interface ArticleLikeEvent {
  userId: string;
  likedAt: string; // ISO timestamp used for rolling 24-hour trending calculation
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  content: string[]; // Paragraph array for clean editorial rendering
  coverImage: string;
  imageCaption: string;
  districtId: string; // Maps to a District.id or 'general-tn'
  category: string;
  authorId: string;
  authorName: string;
  authorDesignation: string;
  publishedAt: string;
  submittedAt: string;
  readTimeMinutes: number;
  status: ArticleStatus;
  rejectionReason?: string;
  deletionReason?: string;
  removedAt?: string;
  removedByUserId?: string;
  removedByName?: string;
  isFeatured: boolean; // Manually selected by Super Admin for Hero Carousel
  featuredBy?: string;
  featuredAt?: string;
  isTopStory: boolean; // Manually selected by Super Admin independently of Featured
  topStoryBy?: string;
  topStoryAt?: string;
  isTrending?: boolean; // Deprecated static flag; trending is computed from 24h likeEvents
  trendingRank?: number;
  likedByUserIds: string[];
  likeEvents: ArticleLikeEvent[]; // Active timestamped likes
  likesBaseCount: number; // Historical lifetime baseline likes
  isLiveUpdate?: boolean;
  liveUpdates?: {
    id: string;
    timestamp: string;
    heading: string;
    detail: string;
  }[];
  isFictionalDemo: boolean;
}

export interface BreakingNewsState {
  isActive: boolean;
  headline: string;
  articleId: string | null;
  updatedAt: string;
  updatedByName: string;
}

export type NotificationType =
  | 'published'
  | 'submission'
  | 'moderation'
  | 'report'
  | 'escalation';

export interface AppNotification {
  id: string;
  userId: string; // '*' for global/role-relevant or specific userId
  districtId: string;
  articleId: string;
  headline: string;
  message: string;
  createdAt: string;
  readByUserIds: string[];
  type?: NotificationType;
  eventKey?: string;
}

export interface DistrictAssignmentPayload {
  adminUserId: string;
  assignedDistrictIds: string[];
}

export interface ArticleSubmissionPayload {
  title: string;
  summary: string;
  content: string;
  districtId: string;
  category: string;
  coverImage: string;
  imageCaption: string;
}

export interface SubscriptionPreference {
  districtId: string;
  instantAlerts: boolean;
  dailyDigest: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export type ReportReason =
  | 'False or inaccurate information'
  | 'Misleading headline or content'
  | 'Inappropriate content'
  | 'Incorrect facts or statistics'
  | 'Copyright concerns'
  | 'Duplicate news'
  | 'Other';

export type ReportStatus =
  | 'new'
  | 'under_review'
  | 'resolved'
  | 'escalated';

export interface ArticleReport {
  id: string;
  articleId: string;
  articleTitle: string;
  districtId: string;
  reporterUserId: string;
  reporterName: string;
  reporterEmail: string;
  reporterIsAnonymous: boolean;
  reason: ReportReason;
  explanation: string;
  submittedAt: string;
  status: ReportStatus;
  reviewedByUserId?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  resolutionNote?: string;
  deletionReason?: string;
  actionTaken?: 'article_removed';
  escalatedToSuperAdmin?: boolean;
  escalatedAt?: string;
}

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
