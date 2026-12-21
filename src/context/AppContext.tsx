import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleSubmissionPayload,
  BreakingNewsState,
  SubscriptionPreference,
  ToastMessage,
  User,
  UserRole,
} from '../types';
import { mockApi } from '../services/mockApi';
import { getInitials, validateDistrictAssignment } from '../utils/newsLogic';
import { getDistrictName } from '../mock/districts';

interface AppContextValue {
  isHydrating: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;

  // Auth
  users: User[];
  currentUser: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    preferredDistrictIds: string[];
  }) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => void;
  updateProfile: (updates: { name: string; bio: string; preferredDistrictIds: string[] }) => void;

  // Data
  articles: Article[];
  comments: ArticleComment[];
  breakingNews: BreakingNewsState;
  notifications: AppNotification[];
  userBookmarks: string[];
  userSubscriptions: SubscriptionPreference[];
  unreadNotificationCount: number;

  // Engagement actions
  toggleLike: (articleId: string) => boolean;
  toggleBookmark: (articleId: string) => boolean;
  addComment: (articleId: string, content: string) => boolean;
  addReply: (commentId: string, content: string) => boolean;
  toggleSubscription: (districtId: string) => boolean;
  updateSubscriptionPreference: (
    districtId: string,
    updates: Partial<Pick<SubscriptionPreference, 'instantAlerts' | 'dailyDigest'>>,
  ) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;

  // Author actions
  submitArticle: (payload: ArticleSubmissionPayload) => Article | null;

  // Moderation & Super Admin actions
  approveArticle: (articleId: string) => void;
  rejectArticle: (articleId: string, reason: string) => void;
  toggleFeaturedArticle: (articleId: string) => void;
  toggleTopStoryArticle: (articleId: string) => void;
  updateUserRole: (userId: string, role: UserRole) => void;
  assignDistricts: (
    adminUserId: string,
    primaryDistrictId: string,
    secondaryDistrictId: string | null,
  ) => { valid: boolean; error?: string };
  updateBreakingNews: (payload: { isActive: boolean; headline: string; articleId: string | null }) => void;

  // UI helpers
  loginPromptAction: string | null;
  openLoginPrompt: (actionLabel: string) => void;
  closeLoginPrompt: () => void;
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  resetDemoState: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrating, setIsHydrating] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => mockApi.loadTheme());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('All News');

  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [breakingNews, setBreakingNews] = useState<BreakingNewsState>({
    isActive: false,
    headline: '',
    articleId: null,
    updatedAt: '',
    updatedByName: '',
  });
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [bookmarksByUser, setBookmarksByUser] = useState<Record<string, string[]>>({});
  const [subscriptionsByUser, setSubscriptionsByUser] = useState<
    Record<string, SubscriptionPreference[]>
  >({});

  const [loginPromptAction, setLoginPromptAction] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate initial mock state
  useEffect(() => {
    let active = true;
    mockApi.hydrate().then((res) => {
      if (!active || !res.success || !res.data) return;
      setUsers(res.data.users);
      setArticles(res.data.articles);
      setComments(res.data.comments);
      setBreakingNews(res.data.breakingNews);
      setNotifications(res.data.notifications);
      setBookmarksByUser(res.data.bookmarksByUser);
      setSubscriptionsByUser(res.data.subscriptionsByUser);
      setCurrentUserId(res.data.currentUserId);
      setIsHydrating(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply Tailwind v4 `.dark` class cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    mockApi.persistTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId],
  );

  const userBookmarks = useMemo(
    () => (currentUser ? bookmarksByUser[currentUser.id] ?? [] : []),
    [bookmarksByUser, currentUser],
  );

  const userSubscriptions = useMemo(
    () => (currentUser ? subscriptionsByUser[currentUser.id] ?? [] : []),
    [subscriptionsByUser, currentUser],
  );

  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    const subIds = new Set(userSubscriptions.map((s) => s.districtId));
    return notifications.filter(
      (n) =>
        n.userId === currentUser.id ||
        n.userId === '*' ||
        subIds.has(n.districtId),
    );
  }, [notifications, currentUser, userSubscriptions]);

  const unreadNotificationCount = useMemo(() => {
    if (!currentUser) return 0;
    return visibleNotifications.filter(
      (n) => !n.readByUserIds.includes(currentUser.id),
    ).length;
  }, [visibleNotifications, currentUser]);

  const openLoginPrompt = useCallback((actionLabel: string) => {
    setLoginPromptAction(actionLabel);
  }, []);

  const closeLoginPrompt = useCallback(() => {
    setLoginPromptAction(null);
  }, []);

  const requireAuth = useCallback(
    (actionLabel: string): boolean => {
      if (!currentUser) {
        openLoginPrompt(actionLabel);
        return false;
      }
      return true;
    },
    [currentUser, openLoginPrompt],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await mockApi.login(email, password, users);
      if (!result.success || !result.data) {
        return { success: false, error: result.error };
      }
      setCurrentUserId(result.data.id);
      mockApi.persistSession(result.data.id);
      pushToast(`Welcome back, ${result.data.name}`, 'Simulated demonstration login active.', 'success');
      return { success: true, user: result.data };
    },
    [users, pushToast],
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      preferredDistrictIds: string[];
    }) => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { success: false, error: 'An account with this email already exists.' };
      }
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: payload.name.trim(),
        email: normalizedEmail,
        password: payload.password,
        role: 'reader',
        avatarInitials: getInitials(payload.name),
        avatarColor: '#176B3A',
        preferredDistrictIds: payload.preferredDistrictIds,
        bio: 'New Tamil Nadu Volunteers reader account (demonstration).',
        joinedAt: new Date().toISOString(),
        isDemoAccount: false,
      };
      const nextUsers = [...users, newUser];
      setUsers(nextUsers);
      mockApi.persistUsers(nextUsers);

      if (payload.preferredDistrictIds.length > 0) {
        const nextSubs = {
          ...subscriptionsByUser,
          [newUser.id]: payload.preferredDistrictIds.map((districtId) => ({
            districtId,
            instantAlerts: true,
            dailyDigest: false,
          })),
        };
        setSubscriptionsByUser(nextSubs);
        mockApi.persistSubscriptions(nextSubs);
      }

      setCurrentUserId(newUser.id);
      mockApi.persistSession(newUser.id);
      pushToast('Account created', `Signed in as ${newUser.name} (Reader demo role).`, 'success');
      return { success: true, user: newUser };
    },
    [users, subscriptionsByUser, pushToast],
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    mockApi.persistSession(null);
    pushToast('Signed out', 'Returned to Visitor browsing mode.', 'info');
  }, [pushToast]);

  const updateProfile = useCallback(
    (updates: { name: string; bio: string; preferredDistrictIds: string[] }) => {
      if (!currentUser) return;
      const nextUsers = users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              name: updates.name.trim() || u.name,
              avatarInitials: getInitials(updates.name.trim() || u.name),
              bio: updates.bio,
              preferredDistrictIds: updates.preferredDistrictIds,
            }
          : u,
      );
      setUsers(nextUsers);
      mockApi.persistUsers(nextUsers);
      pushToast('Profile updated', 'Your preferences have been saved locally.', 'success');
    },
    [currentUser, users, pushToast],
  );

  const toggleLike = useCallback(
    (articleId: string) => {
      if (!requireAuth('like this article')) return false;
      const userId = currentUser!.id;
      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) => {
        if (art.id !== articleId) return art;
        const alreadyLiked = art.likedByUserIds.includes(userId);
        const existingEvents = Array.isArray(art.likeEvents) ? art.likeEvents : [];
        return {
          ...art,
          likedByUserIds: alreadyLiked
            ? art.likedByUserIds.filter((id) => id !== userId)
            : [...art.likedByUserIds, userId],
          likeEvents: alreadyLiked
            ? existingEvents.filter((evt) => evt.userId !== userId)
            : [...existingEvents, { userId, likedAt: nowIso }],
        };
      });
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      return true;
    },
    [requireAuth, currentUser, articles],
  );

  const toggleBookmark = useCallback(
    (articleId: string) => {
      if (!requireAuth('save this article')) return false;
      const userId = currentUser!.id;
      const existing = bookmarksByUser[userId] ?? [];
      const isSaved = existing.includes(articleId);
      const nextList = isSaved
        ? existing.filter((id) => id !== articleId)
        : [articleId, ...existing];
      const nextBookmarks = { ...bookmarksByUser, [userId]: nextList };
      setBookmarksByUser(nextBookmarks);
      mockApi.persistBookmarks(nextBookmarks);
      pushToast(
        isSaved ? 'Removed from Saved Articles' : 'Article saved',
        isSaved ? undefined : 'View anytime under Saved Articles.',
        'info',
      );
      return true;
    },
    [requireAuth, currentUser, bookmarksByUser, pushToast],
  );

  const addComment = useCallback(
    (articleId: string, content: string) => {
      if (!requireAuth('post a comment')) return false;
      const trimmed = content.trim();
      if (!trimmed) return false;
      const newComment: ArticleComment = {
        id: `cmt-${Date.now()}`,
        articleId,
        authorId: currentUser!.id,
        authorName: currentUser!.name,
        authorRole: currentUser!.role,
        content: trimmed,
        createdAt: new Date().toISOString(),
        replies: [],
      };
      const nextComments = [newComment, ...comments];
      setComments(nextComments);
      mockApi.persistComments(nextComments);
      pushToast('Comment posted', 'Your comment has been added to the discussion.', 'success');
      return true;
    },
    [requireAuth, currentUser, comments, pushToast],
  );

  const addReply = useCallback(
    (commentId: string, content: string) => {
      if (!requireAuth('reply to this comment')) return false;
      const trimmed = content.trim();
      if (!trimmed) return false;
      const nextComments = comments.map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: [
            ...c.replies,
            {
              id: `rep-${Date.now()}`,
              authorId: currentUser!.id,
              authorName: currentUser!.name,
              authorRole: currentUser!.role,
              content: trimmed,
              createdAt: new Date().toISOString(),
            },
          ],
        };
      });
      setComments(nextComments);
      mockApi.persistComments(nextComments);
      pushToast('Reply added', undefined, 'success');
      return true;
    },
    [requireAuth, currentUser, comments, pushToast],
  );

  const toggleSubscription = useCallback(
    (districtId: string) => {
      if (!requireAuth('subscribe to this district')) return false;
      const userId = currentUser!.id;
      const currentList = subscriptionsByUser[userId] ?? [];
      const exists = currentList.some((s) => s.districtId === districtId);
      const nextList = exists
        ? currentList.filter((s) => s.districtId !== districtId)
        : [...currentList, { districtId, instantAlerts: true, dailyDigest: false }];
      const nextSubs = { ...subscriptionsByUser, [userId]: nextList };
      setSubscriptionsByUser(nextSubs);
      mockApi.persistSubscriptions(nextSubs);
      pushToast(
        exists
          ? `District notifications disabled`
          : `District notifications enabled`,
        exists
          ? `Stopped alerts for ${getDistrictName(districtId)}.`
          : `Alerts enabled for ${getDistrictName(districtId)}. Manage in Profile.`,
        exists ? 'info' : 'success',
      );
      return true;
    },
    [requireAuth, currentUser, subscriptionsByUser, pushToast],
  );

  const updateSubscriptionPreference = useCallback(
    (
      districtId: string,
      updates: Partial<Pick<SubscriptionPreference, 'instantAlerts' | 'dailyDigest'>>,
    ) => {
      if (!currentUser) return;
      const userId = currentUser.id;
      const currentList = subscriptionsByUser[userId] ?? [];
      const nextList = currentList.map((s) =>
        s.districtId === districtId ? { ...s, ...updates } : s,
      );
      const nextSubs = { ...subscriptionsByUser, [userId]: nextList };
      setSubscriptionsByUser(nextSubs);
      mockApi.persistSubscriptions(nextSubs);
    },
    [currentUser, subscriptionsByUser],
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      if (!currentUser) return;
      const next = notifications.map((n) => {
        if (n.id !== notificationId || n.readByUserIds.includes(currentUser.id)) {
          return n;
        }
        return { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] };
      });
      setNotifications(next);
      mockApi.persistNotifications(next);
    },
    [currentUser, notifications],
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const next = notifications.map((n) =>
      n.readByUserIds.includes(currentUser.id)
        ? n
        : { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] },
    );
    setNotifications(next);
    mockApi.persistNotifications(next);
  }, [currentUser, notifications]);

  const submitArticle = useCallback(
    (payload: ArticleSubmissionPayload): Article | null => {
      if (!currentUser) {
        openLoginPrompt('submit an article');
        return null;
      }
      const paragraphs = payload.content
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      const newArticle: Article = {
        id: `art-${Date.now()}`,
        title: payload.title.trim(),
        summary: payload.summary.trim() || (paragraphs[0] ?? '').slice(0, 165),
        content: paragraphs.length > 0 ? paragraphs : [payload.content.trim()],
        coverImage: payload.coverImage,
        imageCaption: payload.imageCaption.trim() || `Submitted by ${currentUser.name}`,
        districtId: payload.districtId,
        category: payload.category,
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorDesignation:
          currentUser.role === 'volunteer_author'
            ? 'Volunteer Author'
            : currentUser.role === 'super_admin'
              ? 'State Editorial Director'
              : 'Community Contributor',
        publishedAt: new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        readTimeMinutes: Math.max(2, Math.ceil(payload.content.split(/\s+/).length / 180)),
        status: 'pending',
        isFeatured: false,
        isTopStory: false,
        likedByUserIds: [],
        likeEvents: [],
        likesBaseCount: 0,
        isFictionalDemo: true,
      };
      const nextArticles = [newArticle, ...articles];
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast(
        'Article submitted for review',
        `Sent to ${getDistrictName(payload.districtId)} moderation queue.`,
        'success',
      );
      return newArticle;
    },
    [currentUser, openLoginPrompt, articles, pushToast],
  );

  const approveArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      if (!target) return;
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              status: 'approved' as const,
              publishedAt: new Date().toISOString(),
              rejectionReason: undefined,
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);

      const newNotif: AppNotification = {
        id: `notif-${Date.now()}`,
        userId: '*',
        districtId: target.districtId,
        articleId: target.id,
        headline: target.title,
        message: `New story approved in ${getDistrictName(target.districtId)}.`,
        createdAt: new Date().toISOString(),
        readByUserIds: [],
      };
      const nextNotifs = [newNotif, ...notifications];
      setNotifications(nextNotifs);
      mockApi.persistNotifications(nextNotifs);

      pushToast(
        'Article approved & published',
        `Now published in ${getDistrictName(target.districtId)} news feed.`,
        'success',
      );
    },
    [articles, notifications, pushToast],
  );

  const rejectArticle = useCallback(
    (articleId: string, reason: string) => {
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              status: 'rejected' as const,
              isFeatured: false,
              isTopStory: false,
              rejectionReason:
                reason.trim() || 'Declined during district editorial review.',
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast('Article rejected', 'Status updated to Rejected.', 'warning');
    },
    [articles, pushToast],
  );

  const toggleFeaturedArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      if (!target) return;
      if (target.status !== 'approved') {
        pushToast(
          'Cannot feature unpublished article',
          'Only approved and published articles can be selected for Featured News.',
          'warning',
        );
        return;
      }
      const nextArticles = articles.map((art) =>
        art.id === articleId ? { ...art, isFeatured: !art.isFeatured } : art,
      );
      const updated = nextArticles.find((a) => a.id === articleId);
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast(
        updated?.isFeatured ? 'Added to Featured News' : 'Removed from Featured News',
        updated?.isFeatured
          ? 'Now displayed in the homepage hero carousel.'
          : 'Removed from the homepage hero carousel.',
        'info',
      );
    },
    [articles, pushToast],
  );

  const toggleTopStoryArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      if (!target) return;
      if (target.status !== 'approved') {
        pushToast(
          'Cannot select unpublished article',
          'Only approved and published articles can be selected as Top Stories.',
          'warning',
        );
        return;
      }
      const nextArticles = articles.map((art) =>
        art.id === articleId ? { ...art, isTopStory: !art.isTopStory } : art,
      );
      const updated = nextArticles.find((a) => a.id === articleId);
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast(
        updated?.isTopStory ? 'Added to Top Stories' : 'Removed from Top Stories',
        updated?.isTopStory
          ? 'Independently highlighted in the Top Stories section.'
          : 'Removed from the homepage Top Stories section.',
        'info',
      );
    },
    [articles, pushToast],
  );

  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      const nextUsers = users.map((u) => {
        if (u.id !== userId) return u;
        if (role !== 'district_admin') {
          return { ...u, role, primaryDistrictId: null, secondaryDistrictId: null };
        }
        return { ...u, role };
      });
      setUsers(nextUsers);
      mockApi.persistUsers(nextUsers);
      pushToast('User role updated', `Simulated RBAC permissions changed to ${role.replace('_', ' ')}.`, 'success');
    },
    [users, pushToast],
  );

  const assignDistricts = useCallback(
    (
      adminUserId: string,
      primaryDistrictId: string,
      secondaryDistrictId: string | null,
    ) => {
      const check = validateDistrictAssignment(
        users,
        adminUserId,
        primaryDistrictId,
        secondaryDistrictId,
      );
      if (!check.valid) return check;
      const nextUsers = users.map((u) =>
        u.id === adminUserId
          ? {
              ...u,
              role: 'district_admin' as const,
              primaryDistrictId,
              secondaryDistrictId,
            }
          : u,
      );
      setUsers(nextUsers);
      mockApi.persistUsers(nextUsers);
      pushToast(
        'District assignment saved',
        `Primary: ${getDistrictName(primaryDistrictId)}${
          secondaryDistrictId ? ` · Secondary: ${getDistrictName(secondaryDistrictId)}` : ''
        }`,
        'success',
      );
      return { valid: true };
    },
    [users, pushToast],
  );

  const updateBreakingNews = useCallback(
    (payload: { isActive: boolean; headline: string; articleId: string | null }) => {
      const next: BreakingNewsState = {
        isActive: payload.isActive,
        headline: payload.headline.trim(),
        articleId: payload.articleId,
        updatedAt: new Date().toISOString(),
        updatedByName: currentUser?.name ?? 'Super Admin',
      };
      setBreakingNews(next);
      mockApi.persistBreakingNews(next);
      pushToast(
        payload.isActive ? 'Breaking News Activated' : 'Breaking News Deactivated',
        payload.isActive
          ? 'Breaking News banner and navigation tab are now active.'
          : 'Breaking News banner hidden and navigation item disabled.',
        payload.isActive ? 'warning' : 'info',
      );
    },
    [currentUser, pushToast],
  );

  const resetDemoState = useCallback(async () => {
    await mockApi.resetDemoData();
    const res = await mockApi.hydrate();
    if (res.success && res.data) {
      setUsers(res.data.users);
      setArticles(res.data.articles);
      setComments(res.data.comments);
      setBreakingNews(res.data.breakingNews);
      setNotifications(res.data.notifications);
      setBookmarksByUser(res.data.bookmarksByUser);
      setSubscriptionsByUser(res.data.subscriptionsByUser);
      setCurrentUserId(null);
      pushToast('Demo data reset', 'Restored initial sample stories and accounts.', 'info');
    }
  }, [pushToast]);

  const value: AppContextValue = {
    isHydrating,
    theme,
    toggleTheme,
    sidebarOpen,
    setSidebarOpen,
    toggleSidebar,
    selectedCategory,
    setSelectedCategory,
    users,
    currentUser,
    login,
    register,
    logout,
    updateProfile,
    articles,
    comments,
    breakingNews,
    notifications: visibleNotifications,
    userBookmarks,
    userSubscriptions,
    unreadNotificationCount,
    toggleLike,
    toggleBookmark,
    addComment,
    addReply,
    toggleSubscription,
    updateSubscriptionPreference,
    markNotificationRead,
    markAllNotificationsRead,
    submitArticle,
    approveArticle,
    rejectArticle,
    toggleFeaturedArticle,
    toggleTopStoryArticle,
    updateUserRole,
    assignDistricts,
    updateBreakingNews,
    loginPromptAction,
    openLoginPrompt,
    closeLoginPrompt,
    toasts,
    pushToast,
    dismissToast,
    resetDemoState,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
