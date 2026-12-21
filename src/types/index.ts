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

export type ArticleStatus = 'pending' | 'approved' | 'rejected';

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
  password?: string; // Demo-only; never exposed by a real backend
  role: UserRole;
  avatarInitials: string;
  avatarColor: string;
  preferredDistrictIds: string[];
  primaryDistrictId?: string | null;
  secondaryDistrictId?: string | null;
  bio?: string;
  joinedAt: string;
  isDemoAccount?: boolean;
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
  isFeatured: boolean; // Manually selected by Super Admin for Hero Carousel
  isTopStory: boolean; // Manually selected by Super Admin independently of Featured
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

export interface AppNotification {
  id: string;
  userId: string; // '*' for global/role-relevant or specific userId
  districtId: string;
  articleId: string;
  headline: string;
  message: string;
  createdAt: string;
  readByUserIds: string[];
}

export interface DistrictAssignmentPayload {
  adminUserId: string;
  primaryDistrictId: string;
  secondaryDistrictId: string | null;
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

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
