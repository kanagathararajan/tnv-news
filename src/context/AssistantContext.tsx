import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Article } from '../types';
import {
  AssistantConversationContext,
  AssistantLanguage,
  AssistantMessage,
  AssistantQueryProvider,
} from '../types/assistant';
import {
  ASSISTANT_INITIAL_VISIBLE_COUNT,
  localAssistantProvider,
} from '../utils/assistantEngine';
import { useApp } from './AppContext';

interface AssistantContextValue {
  isOpen: boolean;
  isMinimized: boolean;
  messages: AssistantMessage[];
  activeArticle: Article | null;
  language: AssistantLanguage;
  setLanguage: (lang: AssistantLanguage) => void;
  openAssistant: () => void;
  closeAssistant: () => void;
  minimizeAssistant: () => void;
  toggleAssistant: () => void;
  openWithArticle: (article: Article) => void;
  clearArticleContext: () => void;
  sendMessage: (query: string, explicitArticle?: Article | null) => void;
  showMoreResults: (messageId: string) => void;
  startNewChat: () => void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

interface AssistantProviderProps {
  children: React.ReactNode;
  /** Optional provider override for future AI/backend integration. */
  provider?: AssistantQueryProvider;
}

export function AssistantProvider({
  children,
  provider = localAssistantProvider,
}: AssistantProviderProps) {
  const { articles, comments, breakingNews } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [language, setLanguage] = useState<AssistantLanguage>('en-IN');
  const [conversationContext, setConversationContext] =
    useState<AssistantConversationContext>({});

  const idCounterRef = useRef(0);
  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${Date.now()}-${idCounterRef.current}`;
  };

  // Always resolve the live approved article record from AppContext state.
  const activeArticle = useMemo(() => {
    if (!activeArticleId) return null;
    const found = articles.find((a) => a.id === activeArticleId);
    return found && found.status === 'approved' ? found : null;
  }, [activeArticleId, articles]);

  const openAssistant = useCallback(() => {
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
    setIsMinimized(false);
  }, []);

  const minimizeAssistant = useCallback(() => {
    setIsOpen(true);
    setIsMinimized(true);
  }, []);

  const toggleAssistant = useCallback(() => {
    setIsOpen((prevOpen) => {
      if (!prevOpen) {
        setIsMinimized(false);
        return true;
      }
      if (isMinimized) {
        setIsMinimized(false);
        return true;
      }
      return false;
    });
  }, [isMinimized]);

  const openWithArticle = useCallback((article: Article) => {
    if (article.status !== 'approved') return;
    setActiveArticleId(article.id);
    setConversationContext((prev) => ({
      ...prev,
      activeArticleId: article.id,
      lastDistrictId: article.districtId,
    }));
    setIsOpen(true);
    setIsMinimized(false);
  }, []);

  const clearArticleContext = useCallback(() => {
    setActiveArticleId(null);
    setConversationContext((prev) => ({
      ...prev,
      activeArticleId: null,
    }));
  }, []);

  const sendMessage = useCallback(
    (rawQuery: string, explicitArticle?: Article | null) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      const resolvedArticle =
        explicitArticle && explicitArticle.status === 'approved'
          ? explicitArticle
          : activeArticle;

      if (explicitArticle && explicitArticle.status === 'approved') {
        setActiveArticleId(explicitArticle.id);
      }

      const now = new Date();
      const userMsg: AssistantMessage = {
        id: nextId('user'),
        role: 'user',
        text: trimmed,
        createdAt: now.toISOString(),
      };

      const response = provider.respond({
        query: trimmed,
        articles,
        comments,
        breakingNews,
        activeArticle: resolvedArticle,
        context: conversationContext,
        now,
      });

      const assistantArticles = response.articles ?? [];
      const assistantMsg: AssistantMessage = {
        id: nextId('assistant'),
        role: 'assistant',
        text: response.text,
        createdAt: new Date().toISOString(),
        articles: assistantArticles.length > 0 ? assistantArticles : undefined,
        totalMatches: assistantArticles.length > 0 ? assistantArticles.length : undefined,
        visibleCount:
          assistantArticles.length > 0
            ? Math.min(ASSISTANT_INITIAL_VISIBLE_COUNT, assistantArticles.length)
            : undefined,
        keyPoints: response.keyPoints,
        articleContextTitle: response.articleContextTitle,
        articleContextId: response.articleContextId,
        suggestedFollowUps: response.suggestedFollowUps,
        isEmptyState: response.isEmptyState,
        note: response.note,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setConversationContext(response.nextContext);
      setIsOpen(true);
      setIsMinimized(false);
    },
    [activeArticle, articles, breakingNews, comments, conversationContext, provider],
  );

  const showMoreResults = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !msg.articles) return msg;
        const current = msg.visibleCount ?? ASSISTANT_INITIAL_VISIBLE_COUNT;
        return {
          ...msg,
          visibleCount: Math.min(current + ASSISTANT_INITIAL_VISIBLE_COUNT, msg.articles.length),
        };
      }),
    );
  }, []);

  const startNewChat = useCallback(() => {
    setMessages([]);
    setConversationContext({});
    // Keep article context only if the user explicitly re-triggers it from an article page.
    setActiveArticleId(null);
  }, []);

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      isMinimized,
      messages,
      activeArticle,
      language,
      setLanguage,
      openAssistant,
      closeAssistant,
      minimizeAssistant,
      toggleAssistant,
      openWithArticle,
      clearArticleContext,
      sendMessage,
      showMoreResults,
      startNewChat,
    }),
    [
      isOpen,
      isMinimized,
      messages,
      activeArticle,
      language,
      openAssistant,
      closeAssistant,
      minimizeAssistant,
      toggleAssistant,
      openWithArticle,
      clearArticleContext,
      sendMessage,
      showMoreResults,
      startNewChat,
    ],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used within AssistantProvider');
  }
  return ctx;
}
