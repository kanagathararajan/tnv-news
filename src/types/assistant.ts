import { Article, ArticleComment, BreakingNewsState } from './index';

export type AssistantLanguage = 'en-IN' | 'ta-IN';

export type AssistantIntent =
  | 'latest'
  | 'trending'
  | 'breaking'
  | 'district'
  | 'category'
  | 'search'
  | 'article_overview'
  | 'article_key_points'
  | 'article_qa'
  | 'greeting'
  | 'help'
  | 'fallback';

export interface AssistantConversationContext {
  lastDistrictId?: string;
  lastCategory?: string;
  lastIntent?: AssistantIntent;
  activeArticleId?: string | null;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  articles?: Article[];
  totalMatches?: number;
  visibleCount?: number;
  keyPoints?: string[];
  articleContextTitle?: string;
  articleContextId?: string;
  suggestedFollowUps?: string[];
  isEmptyState?: boolean;
  /** Optional subtitle describing source rule (e.g., "Ranked by likes in the last 24 hours"). */
  note?: string;
}

export interface AssistantQueryInput {
  query: string;
  articles: Article[];
  comments: ArticleComment[];
  breakingNews: BreakingNewsState;
  activeArticle?: Article | null;
  context: AssistantConversationContext;
  now?: Date;
}

export interface AssistantResponse {
  intent: AssistantIntent;
  text: string;
  articles?: Article[];
  keyPoints?: string[];
  articleContextTitle?: string;
  articleContextId?: string;
  suggestedFollowUps?: string[];
  isEmptyState?: boolean;
  note?: string;
  nextContext: AssistantConversationContext;
}

/**
 * Provider interface kept intentionally minimal so a future backend or AI
 * service can replace the local keyword/extractive engine without changing UI.
 */
export interface AssistantQueryProvider {
  respond: (input: AssistantQueryInput) => AssistantResponse;
}
