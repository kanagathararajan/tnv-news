import {
  AppNotification,
  Article,
  ArticleComment,
  BreakingNewsState,
} from '../types';

/**
 * Empty placeholder content collections for backend integration.
 * All hardcoded sample articles, comments, likes, featured/top stories,
 * notifications, and breaking news records have been removed.
 */
export const MOCK_ARTICLES: Article[] = [];

export const MOCK_COMMENTS: ArticleComment[] = [];

export const MOCK_INITIAL_BREAKING_NEWS: BreakingNewsState = {
  isActive: false,
  headline: '',
  articleId: null,
  updatedAt: '',
  updatedByName: '',
};

export const MOCK_INITIAL_NOTIFICATIONS: AppNotification[] = [];
