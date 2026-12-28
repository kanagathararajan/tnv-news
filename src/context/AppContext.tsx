import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  ArticleSubmissionPayload,
  BreakingNewsState,
  ReportReason,
  SubscriptionPreference,
  ToastMessage,
  User,
} from '../types';
import { mockApi } from '../services/mockApi';
import {
  buildAuthenticatedArticleRecord,
  canUserRemoveArticle,
  enforceExclusiveDistrictAssignments,
  getAssignedAdminForDistrict,
  getInitials,
  getUserAssignedDistrictIds,
  getVisibleNotificationsForUser,
  isDuplicateNotification,
  transferDistrictAssignment,
  validateArticleEngagement,
  validateDistrictAssignment,
  validateDistrictTransfer,
  validatePasswordStrength,
  validateUniqueEmail,
} from '../utils/newsLogic';
import {
  canAdminActOnReport,
  validateReportSubmission,
} from '../utils/reportLogic';
import { OPERATIONAL_DISTRICTS, getDistrictName } from '../mock/districts';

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
  allNotifications: AppNotification[];
  reports: ArticleReport[];
  bookmarksByUser: Record<string, string[]>;
  userBookmarks: string[];
  userSubscriptions: SubscriptionPreference[];
  unreadNotificationCount: number;

  // Engagement actions
  toggleLike: (articleId: string) => boolean;
  toggleBookmark: (articleId: string) => boolean;
  addComment: (articleId: string, content: string) => boolean;
  addReply: (commentId: string, content: string) => boolean;
  toggleSubscription: (districtId: string) => boolean;
  setDistrictSubscription: (districtId: string, subscribed: boolean) => boolean;
  updateSubscriptionPreference: (
    districtId: string,
    updates: Partial<Pick<SubscriptionPreference, 'instantAlerts' | 'dailyDigest'>>,
  ) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;

  // Author actions
  submitArticle: (payload: ArticleSubmissionPayload, options?: { saveAsDraft?: boolean }) => Article | null;
  updateArticle: (
    articleId: string,
    payload: ArticleSubmissionPayload,
    options?: { saveAsDraft?: boolean },
  ) => { success: boolean; error?: string; article?: Article };

  // Reader report actions
  submitArticleReport: (payload: {
    articleId: string;
    reason: ReportReason;
    explanation: string;
    anonymous: boolean;
  }) => { success: boolean; error?: string; report?: ArticleReport };
  markReportUnderReview: (reportId: string) => void;
  resolveReport: (reportId: string, resolutionNote: string) => void;
  escalateReportToSuperAdmin: (reportId: string, note: string) => void;

  // Moderation & Super Admin actions
  approveArticle: (articleId: string) => void;
  rejectArticle: (articleId: string, reason: string) => void;
  removeArticle: (
    articleId: string,
    deletionReason: string,
  ) => { success: boolean; error?: string };
  toggleFeaturedArticle: (articleId: string) => void;
  toggleTopStoryArticle: (articleId: string) => void;
  updateUserAuthorPermission: (userId: string, enabled: boolean) => void;
  assignDistricts: (
    adminUserId: string,
    assignedDistrictIds: string[],
  ) => { valid: boolean; error?: string };
  reassignDistrict: (
    districtId: string,
    newAdminUserId: string,
  ) => { valid: boolean; error?: string };
  confirmDistrictReassignment: (
    districtId: string,
    newAdminUserId: string,
  ) => { valid: boolean; error?: string };
  unassignDistrict: (districtId: string) => { valid: boolean; error?: string };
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
  const [reports, setReports] = useState<ArticleReport[]>([]);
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
      setReports(res.data.reports);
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

  const visibleNotifications = useMemo(
    () => getVisibleNotificationsForUser(currentUser, notifications, userSubscriptions),
    [notifications, currentUser, userSubscriptions],
  );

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
      const emailCheck = validateUniqueEmail(payload.email, users);
      if (!emailCheck.valid) {
        return { success: false, error: emailCheck.error };
      }
      const passwordCheck = validatePasswordStrength(payload.password);
      if (!passwordCheck.valid) {
        return { success: false, error: passwordCheck.error };
      }
      const normalizedEmail = emailCheck.normalizedEmail;
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: payload.name.trim(),
        email: normalizedEmail,
        password: payload.password,
        role: 'reader',
        avatarInitials: getInitials(payload.name),
        avatarColor: '#176B3A',
        preferredDistrictIds: payload.preferredDistrictIds,
        assignedDistrictIds: [],
        hasAuthorPermission: false,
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
      const targetArticle = articles.find((a) => a.id === articleId);
      const check = validateArticleEngagement(currentUser, targetArticle, 'like an article');
      if (!check.valid) {
        pushToast('Action unavailable', check.error, 'error');
        return false;
      }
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
            : [
                ...existingEvents.filter((evt) => evt.userId !== userId),
                { userId, likedAt: nowIso },
              ],
        };
      });
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      return true;
    },
    [requireAuth, currentUser, articles, pushToast],
  );

  const toggleBookmark = useCallback(
    (articleId: string) => {
      if (!requireAuth('save this article')) return false;
      const targetArticle = articles.find((a) => a.id === articleId);
      const check = validateArticleEngagement(currentUser, targetArticle, 'save an article');
      if (!check.valid) {
        pushToast('Action unavailable', check.error, 'error');
        return false;
      }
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
    [requireAuth, currentUser, articles, bookmarksByUser, pushToast],
  );

  const addComment = useCallback(
    (articleId: string, content: string) => {
      if (!requireAuth('post a comment')) return false;
      const targetArticle = articles.find((a) => a.id === articleId);
      const check = validateArticleEngagement(currentUser, targetArticle, 'comment');
      if (!check.valid) {
        pushToast('Action unavailable', check.error, 'error');
        return false;
      }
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
    [requireAuth, currentUser, articles, comments, pushToast],
  );

  const addReply = useCallback(
    (commentId: string, content: string) => {
      if (!requireAuth('reply to this comment')) return false;
      const parentComment = comments.find((c) => c.id === commentId);
      if (!parentComment) {
        pushToast('Action unavailable', 'The parent comment could not be found.', 'error');
        return false;
      }
      const targetArticle = articles.find((a) => a.id === parentComment.articleId);
      const check = validateArticleEngagement(currentUser, targetArticle, 'reply to a comment');
      if (!check.valid) {
        pushToast('Action unavailable', check.error, 'error');
        return false;
      }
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
    [requireAuth, currentUser, articles, comments, pushToast],
  );

  const setDistrictSubscription = useCallback(
    (districtId: string, subscribed: boolean) => {
      if (!requireAuth('subscribe to this district')) return false;
      const userId = currentUser!.id;
      const currentList = subscriptionsByUser[userId] ?? [];
      const exists = currentList.some((s) => s.districtId === districtId);
      if (exists === subscribed) return true;
      const nextList = subscribed
        ? [...currentList, { districtId, instantAlerts: true, dailyDigest: false }]
        : currentList.filter((s) => s.districtId !== districtId);
      const nextSubs = { ...subscriptionsByUser, [userId]: nextList };
      setSubscriptionsByUser(nextSubs);
      mockApi.persistSubscriptions(nextSubs);
      pushToast(
        subscribed
          ? `District notifications enabled`
          : `District notifications disabled`,
        subscribed
          ? `Alerts enabled for ${getDistrictName(districtId)}. Manage in Profile.`
          : `Stopped alerts for ${getDistrictName(districtId)}.`,
        subscribed ? 'success' : 'info',
      );
      return true;
    },
    [requireAuth, currentUser, subscriptionsByUser, pushToast],
  );

  const toggleSubscription = useCallback(
    (districtId: string) => {
      if (!requireAuth('subscribe to this district')) return false;
      const userId = currentUser!.id;
      const currentList = subscriptionsByUser[userId] ?? [];
      const exists = currentList.some((s) => s.districtId === districtId);
      return setDistrictSubscription(districtId, !exists);
    },
    [requireAuth, currentUser, subscriptionsByUser, setDistrictSubscription],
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
    (payload: ArticleSubmissionPayload, options?: { saveAsDraft?: boolean }): Article | null => {
      if (!currentUser) {
        openLoginPrompt('submit an article');
        return null;
      }
      const authCheck = mockApi.authorizeArticleCreation(currentUser);
      if (!authCheck.success) {
        pushToast(
          'Access denied',
          authCheck.error ?? 'Only users with the Author role can write or submit articles.',
          'error',
        );
        return null;
      }
      const isDraft = Boolean(options?.saveAsDraft);
      const nowIso = new Date().toISOString();
      const newArticle = buildAuthenticatedArticleRecord(currentUser, payload, {
        saveAsDraft: isDraft,
        nowIso,
      });
      if (!newArticle) {
        pushToast(
          'Access denied',
          'Only users with the Author role can write or submit articles.',
          'error',
        );
        return null;
      }
      const nextArticles = [newArticle, ...articles];
      if (!mockApi.persistArticles(nextArticles)) {
        pushToast(
          'Storage limit reached',
          'Unable to save article in browser storage. Try a smaller cover image (under 2 MB).',
          'error',
        );
        return null;
      }
      setArticles(nextArticles);

      if (!isDraft) {
        // Strict 1-to-many routing: route strictly to the single District Admin assigned to this district,
        // or alert Super Admin(s) if the district is currently unassigned.
        const assignedAdmin = getAssignedAdminForDistrict(users, payload.districtId);
        if (assignedAdmin) {
          const eventKey = `sub:${newArticle.id}:${payload.districtId}:${nowIso}`;
          if (
            !isDuplicateNotification(notifications, {
              userId: assignedAdmin.id,
              articleId: newArticle.id,
              districtId: payload.districtId,
              type: 'submission',
              eventKey,
            })
          ) {
            const subNotif: AppNotification = {
              id: `notif-sub-${Date.now()}-${assignedAdmin.id}`,
              userId: assignedAdmin.id,
              districtId: payload.districtId,
              articleId: newArticle.id,
              type: 'submission',
              eventKey,
              headline: `New Submission: ${newArticle.title}`,
              message: `Submitted by ${currentUser.name} for ${getDistrictName(payload.districtId)} review.`,
              createdAt: nowIso,
              readByUserIds: [],
            };
            const nextNotifs = [subNotif, ...notifications];
            setNotifications(nextNotifs);
            mockApi.persistNotifications(nextNotifs);
          }
          pushToast(
            'Article submitted for review',
            `Routed to ${assignedAdmin.name} (${getDistrictName(payload.districtId)} desk).`,
            'success',
          );
        } else {
          const superAdmins = users.filter((u) => u.role === 'super_admin');
          if (superAdmins.length > 0) {
            const pendingAssignNotifs: AppNotification[] = superAdmins
              .filter(
                (sa) =>
                  !isDuplicateNotification(notifications, {
                    userId: sa.id,
                    articleId: newArticle.id,
                    districtId: payload.districtId,
                    type: 'submission',
                    eventKey: `sub-unassigned:${newArticle.id}:${payload.districtId}:${nowIso}`,
                  }),
              )
              .map((sa) => ({
                id: `notif-unassigned-${Date.now()}-${sa.id}`,
                userId: sa.id,
                districtId: payload.districtId,
                articleId: newArticle.id,
                type: 'submission',
                eventKey: `sub-unassigned:${newArticle.id}:${payload.districtId}:${nowIso}`,
                headline: `Pending Assignment: ${newArticle.title}`,
                message: `${getDistrictName(payload.districtId)} has no assigned District Admin. Please assign one to review.`,
                createdAt: nowIso,
                readByUserIds: [],
              }));
            if (pendingAssignNotifs.length > 0) {
              const nextNotifs = [...pendingAssignNotifs, ...notifications];
              setNotifications(nextNotifs);
              mockApi.persistNotifications(nextNotifs);
            }
          }
          pushToast(
            'Article submitted — awaiting admin assignment',
            `${getDistrictName(payload.districtId)} has no assigned District Admin. Flagged for Super Admin.`,
            'warning',
          );
        }
      } else {
        pushToast(
          'Draft saved',
          'Saved privately under your Drafts. Only you can view or edit it.',
          'info',
        );
      }
      return newArticle;
    },
    [currentUser, openLoginPrompt, articles, users, notifications, pushToast],
  );

  const updateArticle = useCallback(
    (
      articleId: string,
      payload: ArticleSubmissionPayload,
      options?: { saveAsDraft?: boolean },
    ): { success: boolean; error?: string; article?: Article } => {
      const target = articles.find((a) => a.id === articleId);
      if (!target) {
        return { success: false, error: 'Article not found.' };
      }
      const authCheck = mockApi.authorizeArticleEdit(currentUser, target);
      if (!authCheck.success) {
        pushToast('Access denied', authCheck.error, 'error');
        return { success: false, error: authCheck.error };
      }
      const isDraft = Boolean(options?.saveAsDraft);
      const nowIso = new Date().toISOString();
      const paragraphs = payload.content
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      const updatedArticle: Article = {
        ...target,
        title: payload.title.trim(),
        summary: payload.summary.trim() || (paragraphs[0] ?? '').slice(0, 165),
        content: paragraphs.length > 0 ? paragraphs : [payload.content.trim()],
        coverImage: payload.coverImage,
        imageCaption: payload.imageCaption.trim() || target.imageCaption,
        districtId: payload.districtId,
        category: payload.category,
        authorId: target.authorId,
        authorName: target.authorName,
        authorDesignation: target.authorDesignation,
        submittedAt: nowIso,
        readTimeMinutes: Math.max(2, Math.ceil(payload.content.split(/\s+/).length / 180)),
        status: isDraft ? 'draft' : 'pending',
        rejectionReason: isDraft ? target.rejectionReason : undefined,
      };
      const nextArticles = articles.map((a) =>
        a.id === articleId ? updatedArticle : a,
      );
      if (!mockApi.persistArticles(nextArticles)) {
        const msg = 'Unable to save article in browser storage. Try a smaller cover image (under 2 MB).';
        pushToast('Storage limit reached', msg, 'error');
        return { success: false, error: msg };
      }
      setArticles(nextArticles);

      const districtChanged = payload.districtId !== target.districtId;
      const isResubmission = target.status === 'rejected';
      const isPendingDistrictChange = target.status === 'pending' && districtChanged;
      const shouldRouteToModerator =
        !isDraft && (target.status === 'draft' || isResubmission || isPendingDistrictChange);

      if (shouldRouteToModerator) {
        const assignedAdmin = getAssignedAdminForDistrict(users, payload.districtId);
        const authorName = currentUser?.name ?? 'Author';
        const destName = getDistrictName(payload.districtId);
        if (assignedAdmin) {
          const eventKey = `sub:${updatedArticle.id}:${payload.districtId}:${nowIso}`;
          if (
            !isDuplicateNotification(notifications, {
              userId: assignedAdmin.id,
              articleId: updatedArticle.id,
              districtId: payload.districtId,
              type: 'submission',
              eventKey,
            })
          ) {
            const subNotif: AppNotification = {
              id: `notif-sub-${Date.now()}-${assignedAdmin.id}`,
              userId: assignedAdmin.id,
              districtId: payload.districtId,
              articleId: updatedArticle.id,
              type: 'submission',
              eventKey,
              headline: isResubmission
                ? `Resubmitted: ${updatedArticle.title}`
                : isPendingDistrictChange
                  ? `Reassigned Submission: ${updatedArticle.title}`
                  : `New Submission: ${updatedArticle.title}`,
              message: isResubmission
                ? `Resubmitted by ${authorName} for ${destName} review.`
                : isPendingDistrictChange
                  ? `Moved from ${getDistrictName(target.districtId)} to ${destName} by ${authorName} for review.`
                  : `Submitted by ${authorName} for ${destName} review.`,
              createdAt: nowIso,
              readByUserIds: [],
            };
            const nextNotifs = [subNotif, ...notifications];
            setNotifications(nextNotifs);
            mockApi.persistNotifications(nextNotifs);
          }
        } else {
          const superAdmins = users.filter((u) => u.role === 'super_admin');
          if (superAdmins.length > 0) {
            const eventKey = `sub-unassigned:${updatedArticle.id}:${payload.districtId}:${nowIso}`;
            const pendingAssignNotifs: AppNotification[] = superAdmins
              .filter(
                (sa) =>
                  !isDuplicateNotification(notifications, {
                    userId: sa.id,
                    articleId: updatedArticle.id,
                    districtId: payload.districtId,
                    type: 'submission',
                    eventKey,
                  }),
              )
              .map((sa) => ({
                id: `notif-unassigned-${Date.now()}-${sa.id}`,
                userId: sa.id,
                districtId: payload.districtId,
                articleId: updatedArticle.id,
                type: 'submission',
                eventKey,
                headline: `Pending Assignment: ${updatedArticle.title}`,
                message: `${destName} has no assigned District Admin. Please assign one to review.`,
                createdAt: nowIso,
                readByUserIds: [],
              }));
            if (pendingAssignNotifs.length > 0) {
              const nextNotifs = [...pendingAssignNotifs, ...notifications];
              setNotifications(nextNotifs);
              mockApi.persistNotifications(nextNotifs);
            }
          }
        }
      }

      pushToast(
        isDraft ? 'Draft updated' : 'Article updated & submitted',
        isDraft
          ? 'Your private draft changes have been saved.'
          : `Sent to ${getDistrictName(payload.districtId)} pending review queue.`,
        isDraft ? 'info' : 'success',
      );
      return { success: true, article: updatedArticle };
    },
    [articles, currentUser, users, notifications, pushToast],
  );

  const submitArticleReport = useCallback(
    (payload: {
      articleId: string;
      reason: ReportReason;
      explanation: string;
      anonymous: boolean;
    }) => {
      if (!currentUser) {
        openLoginPrompt('report an article');
        return { success: false, error: 'Please sign in to report an article.' };
      }
      const targetArticle = articles.find((a) => a.id === payload.articleId);
      const engagementCheck = validateArticleEngagement(currentUser, targetArticle, 'report an article');
      if (!engagementCheck.valid || !targetArticle) {
        return {
          success: false,
          error: engagementCheck.error ?? 'Only approved published articles can be reported.',
        };
      }
      const check = validateReportSubmission(
        reports,
        payload.articleId,
        currentUser.id,
        payload.reason,
        payload.explanation,
      );
      if (!check.valid) {
        return { success: false, error: check.error };
      }

      const nowIso = new Date().toISOString();
      const newReport: ArticleReport = {
        id: `rpt-${Date.now().toString().slice(-6)}`,
        articleId: targetArticle.id,
        articleTitle: targetArticle.title,
        districtId: targetArticle.districtId,
        reporterUserId: currentUser.id,
        reporterName: currentUser.name,
        reporterEmail: currentUser.email,
        reporterIsAnonymous: payload.anonymous,
        reason: payload.reason,
        explanation: payload.explanation.trim(),
        submittedAt: nowIso,
        status: 'new',
      };

      const nextReports = [newReport, ...reports];
      setReports(nextReports);
      mockApi.persistReports(nextReports);

      // Strict 1-to-many routing: route each report strictly to the single District Admin
      // responsible for the article's district, or escalate to Super Admin if unassigned.
      const responsibleAdmin = getAssignedAdminForDistrict(users, targetArticle.districtId);
      if (responsibleAdmin) {
        const adminNotif: AppNotification = {
          id: `notif-rpt-${Date.now()}-${responsibleAdmin.id}`,
          userId: responsibleAdmin.id,
          districtId: targetArticle.districtId,
          articleId: targetArticle.id,
          type: 'report',
          eventKey: `rpt:${newReport.id}`,
          headline: `Reader Report: ${targetArticle.title}`,
          message: `${payload.reason} — routed to ${getDistrictName(targetArticle.districtId)} desk.`,
          createdAt: nowIso,
          readByUserIds: [],
        };
        const nextNotifs = [adminNotif, ...notifications];
        setNotifications(nextNotifs);
        mockApi.persistNotifications(nextNotifs);
      } else {
        const superAdmins = users.filter((u) => u.role === 'super_admin');
        if (superAdmins.length > 0) {
          const saNotifs: AppNotification[] = superAdmins.map((sa) => ({
            id: `notif-rpt-unassigned-${Date.now()}-${sa.id}`,
            userId: sa.id,
            districtId: targetArticle.districtId,
            articleId: targetArticle.id,
            type: 'report',
            eventKey: `rpt:${newReport.id}`,
            headline: `Unassigned District Report: ${targetArticle.title}`,
            message: `${payload.reason} — ${getDistrictName(targetArticle.districtId)} has no assigned District Admin.`,
            createdAt: nowIso,
            readByUserIds: [],
          }));
          const nextNotifs = [...saNotifs, ...notifications];
          setNotifications(nextNotifs);
          mockApi.persistNotifications(nextNotifs);
        }
      }

      // IMPORTANT: Never automatically remove or reject an article when reported.
      pushToast(
        'Report submitted',
        `Routed to the ${getDistrictName(targetArticle.districtId)} editorial desk for review.`,
        'info',
      );
      return { success: true, report: newReport };
    },
    [currentUser, openLoginPrompt, articles, reports, users, notifications, pushToast],
  );

  const markReportUnderReview = useCallback(
    (reportId: string) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target || !canAdminActOnReport(currentUser, target.districtId)) {
        pushToast(
          'Action restricted',
          'Only an assigned District Admin or Super Admin can update report status.',
          'warning',
        );
        return;
      }
      const nowIso = new Date().toISOString();
      const nextReports = reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'under_review' as const,
              reviewedByUserId: currentUser?.id,
              reviewedByName: currentUser?.name,
              reviewedAt: nowIso,
            }
          : r,
      );
      setReports(nextReports);
      mockApi.persistReports(nextReports);
      pushToast('Report marked Under Review', `Reference ${target.id} is now in active triage.`, 'info');
    },
    [reports, currentUser, pushToast],
  );

  const resolveReport = useCallback(
    (reportId: string, resolutionNote: string) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target || !canAdminActOnReport(currentUser, target.districtId)) {
        pushToast(
          'Action restricted',
          'Only an assigned District Admin or Super Admin can resolve reports.',
          'warning',
        );
        return;
      }
      const nowIso = new Date().toISOString();
      const nextReports = reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'resolved' as const,
              reviewedByUserId: currentUser?.id,
              reviewedByName: currentUser?.name,
              reviewedAt: nowIso,
              resolutionNote:
                resolutionNote.trim() || 'Reviewed and resolved by district editorial desk.',
            }
          : r,
      );
      setReports(nextReports);
      mockApi.persistReports(nextReports);
      pushToast('Report resolved', `Reference ${target.id} has been marked Resolved.`, 'success');
    },
    [reports, currentUser, pushToast],
  );

  const escalateReportToSuperAdmin = useCallback(
    (reportId: string, note: string) => {
      const target = reports.find((r) => r.id === reportId);
      if (!target || !canAdminActOnReport(currentUser, target.districtId)) {
        pushToast(
          'Action restricted',
          'Only an assigned District Admin or Super Admin can escalate reports.',
          'warning',
        );
        return;
      }
      const nowIso = new Date().toISOString();
      const nextReports = reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'escalated' as const,
              escalatedToSuperAdmin: true,
              escalatedAt: nowIso,
              reviewedByUserId: currentUser?.id,
              reviewedByName: currentUser?.name,
              reviewedAt: nowIso,
              resolutionNote:
                note.trim() || 'Escalated to Super Admin for state-level editorial review.',
            }
          : r,
      );
      setReports(nextReports);
      mockApi.persistReports(nextReports);

      // Notify Super Admin accounts
      const superAdmins = users.filter((u) => u.role === 'super_admin');
      if (superAdmins.length > 0) {
        const escalationNotifs: AppNotification[] = superAdmins.map((sa) => ({
          id: `notif-esc-${Date.now()}-${sa.id}`,
          userId: sa.id,
          districtId: target.districtId,
          articleId: target.articleId,
          type: 'escalation',
          eventKey: `esc:${target.id}:${nowIso}`,
          headline: `Escalated Report: ${target.articleTitle}`,
          message: `Escalated from ${getDistrictName(target.districtId)} by ${currentUser?.name ?? 'District Admin'}.`,
          createdAt: nowIso,
          readByUserIds: [],
        }));
        const nextNotifs = [...escalationNotifs, ...notifications];
        setNotifications(nextNotifs);
        mockApi.persistNotifications(nextNotifs);
      }

      pushToast(
        'Escalated to Super Admin',
        `Reference ${target.id} forwarded to the State Editorial Desk.`,
        'warning',
      );
    },
    [reports, currentUser, users, notifications, pushToast],
  );

  const approveArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      if (!target || target.status === 'approved') return;
      const authCheck = mockApi.authorizeArticleModeration(currentUser, target);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return;
      }
      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              status: 'approved' as const,
              publishedAt: nowIso,
              rejectionReason: undefined,
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);

      // Generate notifications for:
      // 1) District subscribers with instant alerts active (type: 'published')
      // 2) The article's author (type: 'moderation')
      // Type-aware deduplication ensures submission alerts never block publication alerts.
      const subscribedUserIds = Object.entries(subscriptionsByUser)
        .filter(([, subs]) =>
          subs.some((s) => s.districtId === target.districtId && s.instantAlerts),
        )
        .map(([uid]) => uid);

      const districtName = getDistrictName(target.districtId);
      const freshNotifs: AppNotification[] = [];
      const publishEventKey = `published:${target.id}:${target.submittedAt}`;
      for (const uid of subscribedUserIds) {
        if (
          !isDuplicateNotification(notifications, {
            userId: uid,
            articleId: target.id,
            districtId: target.districtId,
            type: 'published',
            eventKey: publishEventKey,
          })
        ) {
          freshNotifs.push({
            id: `notif-${Date.now()}-${uid}`,
            userId: uid,
            districtId: target.districtId,
            articleId: target.id,
            type: 'published',
            eventKey: publishEventKey,
            headline: target.title,
            message: `New story approved in ${districtName}.`,
            createdAt: nowIso,
            readByUserIds: [],
          });
        }
      }

      const approvalEventKey = `approved:${target.id}:${target.submittedAt}`;
      if (
        target.authorId &&
        !isDuplicateNotification(notifications, {
          userId: target.authorId,
          articleId: target.id,
          districtId: target.districtId,
          type: 'moderation',
          eventKey: approvalEventKey,
        })
      ) {
        freshNotifs.push({
          id: `notif-mod-app-${Date.now()}-${target.authorId}`,
          userId: target.authorId,
          districtId: target.districtId,
          articleId: target.id,
          type: 'moderation',
          eventKey: approvalEventKey,
          headline: `Article Approved: ${target.title}`,
          message: `Your article "${target.title}" has been approved and published in ${districtName}.`,
          createdAt: nowIso,
          readByUserIds: [],
        });
      }

      if (freshNotifs.length > 0) {
        const nextNotifs = [...freshNotifs, ...notifications];
        setNotifications(nextNotifs);
        mockApi.persistNotifications(nextNotifs);
      }

      pushToast(
        'Article approved & published',
        `Now published in ${districtName} news feed.`,
        'success',
      );
    },
    [articles, currentUser, notifications, subscriptionsByUser, pushToast],
  );

  const rejectArticle = useCallback(
    (articleId: string, reason: string) => {
      const target = articles.find((a) => a.id === articleId);
      if (!target || target.status === 'removed') return;
      const authCheck = mockApi.authorizeArticleModeration(currentUser, target);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return;
      }
      const rejectionText =
        reason.trim() || 'Declined during district editorial review.';
      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              status: 'rejected' as const,
              isFeatured: false,
              isTopStory: false,
              rejectionReason: rejectionText,
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);

      const rejectionEventKey = `rejected:${target.id}:${target.submittedAt}:${rejectionText}`;
      if (
        target.authorId &&
        !isDuplicateNotification(notifications, {
          userId: target.authorId,
          articleId: target.id,
          districtId: target.districtId,
          type: 'moderation',
          eventKey: rejectionEventKey,
        })
      ) {
        const authorNotif: AppNotification = {
          id: `notif-mod-rej-${Date.now()}-${target.authorId}`,
          userId: target.authorId,
          districtId: target.districtId,
          articleId: target.id,
          type: 'moderation',
          eventKey: rejectionEventKey,
          headline: `Article Rejected: ${target.title}`,
          message: `Your article "${target.title}" was declined in ${getDistrictName(target.districtId)}. Feedback: ${rejectionText}`,
          createdAt: nowIso,
          readByUserIds: [],
        };
        const nextNotifs = [authorNotif, ...notifications];
        setNotifications(nextNotifs);
        mockApi.persistNotifications(nextNotifs);
      }

      pushToast('Article rejected', 'Status updated to Rejected.', 'warning');
    },
    [articles, currentUser, notifications, pushToast],
  );

  const removeArticle = useCallback(
    (
      articleId: string,
      deletionReason: string,
    ): { success: boolean; error?: string } => {
      const target = articles.find((a) => a.id === articleId);
      if (!target) {
        const error = 'Selected article could not be found.';
        pushToast('Removal failed', error, 'error');
        return { success: false, error };
      }
      if (target.status === 'removed') {
        const error = 'This article has already been removed.';
        pushToast('Already removed', error, 'warning');
        return { success: false, error };
      }
      if (!canUserRemoveArticle(currentUser, target)) {
        const error =
          'You do not have permission to remove articles from this district.';
        pushToast('Action denied', error, 'error');
        return { success: false, error };
      }
      const trimmedReason = deletionReason.trim();
      if (!trimmedReason) {
        const error = 'Please provide a reason before removing this article.';
        pushToast('Reason required', error, 'warning');
        return { success: false, error };
      }

      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              status: 'removed' as const,
              isFeatured: false,
              isTopStory: false,
              deletionReason: trimmedReason,
              removedAt: nowIso,
              removedByUserId: currentUser?.id,
              removedByName: currentUser?.name,
            }
          : art,
      );
      if (!mockApi.persistArticles(nextArticles)) {
        const error =
          'Could not save article removal due to browser storage limits.';
        pushToast('Storage limit reached', error, 'error');
        return { success: false, error };
      }
      setArticles(nextArticles);

      // Deactivate Breaking News banner if it referenced the removed article
      if (breakingNews.isActive && breakingNews.articleId === articleId) {
        const nextBreaking: BreakingNewsState = {
          isActive: false,
          headline: '',
          articleId: null,
          updatedAt: nowIso,
          updatedByName: currentUser?.name ?? 'Admin',
        };
        setBreakingNews(nextBreaking);
        mockApi.persistBreakingNews(nextBreaking);
      }

      // Resolve all non-resolved reports linked to the removed article, preserving history
      let resolvedReportsCount = 0;
      const nextReports = reports.map((r) => {
        if (r.articleId !== articleId || r.status === 'resolved') return r;
        resolvedReportsCount += 1;
        const combinedNote = r.resolutionNote?.trim()
          ? `${r.resolutionNote.trim()} | Article removed: ${trimmedReason}`
          : `Article removed: ${trimmedReason}`;
        return {
          ...r,
          status: 'resolved' as const,
          reviewedByUserId: currentUser?.id,
          reviewedByName: currentUser?.name,
          reviewedAt: nowIso,
          deletionReason: trimmedReason,
          actionTaken: 'article_removed' as const,
          resolutionNote: combinedNote,
        };
      });
      if (resolvedReportsCount > 0) {
        if (mockApi.persistReports(nextReports)) {
          setReports(nextReports);
        }
      }

      // Notify original Author (targeted, deduped, never exposes private body content)
      const removalEventKey = `removed:${target.id}:${nowIso.slice(0, 16)}:${trimmedReason}`;
      if (
        target.authorId &&
        !isDuplicateNotification(notifications, {
          userId: target.authorId,
          articleId: target.id,
          districtId: target.districtId,
          type: 'moderation',
          eventKey: removalEventKey,
        })
      ) {
        const authorNotif: AppNotification = {
          id: `notif-mod-rem-${Date.now()}-${target.authorId}`,
          userId: target.authorId,
          districtId: target.districtId,
          articleId: target.id,
          type: 'moderation',
          eventKey: removalEventKey,
          headline: 'Article Removed',
          message: `Your article "${target.title}" has been removed by the admin. Reason: ${trimmedReason}.`,
          createdAt: nowIso,
          readByUserIds: [],
        };
        const nextNotifs = [authorNotif, ...notifications];
        if (mockApi.persistNotifications(nextNotifs)) {
          setNotifications(nextNotifs);
        }
      }

      pushToast(
        'Article removed',
        resolvedReportsCount > 0
          ? `Removed from public view and ${resolvedReportsCount} associated ${
              resolvedReportsCount === 1 ? 'report' : 'reports'
            } marked Resolved.`
          : 'Removed from public view. Author has been notified.',
        'warning',
      );
      return { success: true };
    },
    [articles, breakingNews, currentUser, notifications, pushToast, reports],
  );

  const toggleFeaturedArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      const authCheck = mockApi.authorizeEditorialSelection(currentUser, target);
      if (!authCheck.success || !target || !currentUser) {
        pushToast('Action denied', authCheck.error ?? 'Unable to update Featured News.', 'error');
        return;
      }
      const nextIsFeatured = !target.isFeatured;
      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              isFeatured: nextIsFeatured,
              featuredBy: nextIsFeatured ? currentUser.name : undefined,
              featuredAt: nextIsFeatured ? nowIso : undefined,
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast(
        nextIsFeatured
          ? 'Article added to Featured News.'
          : 'Article removed from Featured News.',
        nextIsFeatured
          ? 'Now displayed in the Featured News section.'
          : 'Removed from the Featured News section.',
        nextIsFeatured ? 'success' : 'info',
      );
    },
    [articles, currentUser, pushToast],
  );

  const toggleTopStoryArticle = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      const authCheck = mockApi.authorizeEditorialSelection(currentUser, target);
      if (!authCheck.success || !target || !currentUser) {
        pushToast('Action denied', authCheck.error ?? 'Unable to update Top Stories.', 'error');
        return;
      }
      const nextIsTopStory = !target.isTopStory;
      const nowIso = new Date().toISOString();
      const nextArticles = articles.map((art) =>
        art.id === articleId
          ? {
              ...art,
              isTopStory: nextIsTopStory,
              topStoryBy: nextIsTopStory ? currentUser.name : undefined,
              topStoryAt: nextIsTopStory ? nowIso : undefined,
            }
          : art,
      );
      setArticles(nextArticles);
      mockApi.persistArticles(nextArticles);
      pushToast(
        nextIsTopStory
          ? 'Article added to Top Stories.'
          : 'Article removed from Top Stories.',
        nextIsTopStory
          ? 'Now displayed in the Top Stories section.'
          : 'Removed from the Top Stories section.',
        nextIsTopStory ? 'success' : 'info',
      );
    },
    [articles, currentUser, pushToast],
  );

  const updateUserAuthorPermission = useCallback(
    (_userId: string, enabled: boolean) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return;
      }
      if (enabled) {
        pushToast(
          'Role separation enforced',
          'Only users with the Author role can write or submit articles. Overlapping Author access cannot be granted to non-Author roles.',
          'error',
        );
        return;
      }
      const target = users.find((u) => u.id === _userId);
      if (!target || target.role === 'volunteer_author') return;
      const nextUsers = users.map((u) =>
        u.id === _userId ? { ...u, hasAuthorPermission: false } : u,
      );
      if (mockApi.persistUsers(nextUsers)) {
        setUsers(nextUsers);
      }
    },
    [users, currentUser, pushToast],
  );

  const assignDistricts = useCallback(
    (adminUserId: string, assignedDistrictIds: string[]) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return { valid: false, error: authCheck.error };
      }
      const check = validateDistrictAssignment(
        users,
        adminUserId,
        assignedDistrictIds,
        OPERATIONAL_DISTRICTS.map((d) => d.id),
      );
      if (!check.valid || !check.normalizedDistrictIds) return check;
      const normalized = check.normalizedDistrictIds;
      const target = users.find((u) => u.id === adminUserId);
      const targetAuth = mockApi.authorizeDistrictAssignment(currentUser, target);
      if (!targetAuth.success) {
        pushToast('Action denied', targetAuth.error, 'error');
        return { valid: false, error: targetAuth.error };
      }
      const previousDistricts = target ? getUserAssignedDistrictIds(target) : [];
      const addedDistricts = normalized.filter((id) => !previousDistricts.includes(id));
      const removedDistricts = previousDistricts.filter((id) => !normalized.includes(id));

      const nextUsers = enforceExclusiveDistrictAssignments(
        users.map((u) =>
          u.id === adminUserId
            ? {
                ...u,
                assignedDistrictIds: normalized,
                hasAuthorPermission: false,
              }
            : u,
        ),
      );
      if (!mockApi.persistUsers(nextUsers)) {
        const error = 'Could not save district assignments due to browser storage limits.';
        pushToast('Storage limit reached', error, 'error');
        return { valid: false, error };
      }
      setUsers(nextUsers);

      // Generate targeted notifications only when districts actually changed
      if (addedDistricts.length > 0 || removedDistricts.length > 0) {
        const nowIso = new Date().toISOString();
        const minuteBucket = nowIso.slice(0, 16);
        const pendingNotifs: AppNotification[] = [];

        for (const districtId of addedDistricts) {
          const districtName = getDistrictName(districtId);
          const inKey = `assign-in:${districtId}:${adminUserId}:${minuteBucket}`;
          if (
            !isDuplicateNotification([...pendingNotifs, ...notifications], {
              userId: adminUserId,
              articleId: '',
              districtId,
              type: 'submission',
              eventKey: inKey,
            })
          ) {
            pendingNotifs.push({
              id: `notif-sub-ain-${Date.now()}-${districtId}-${adminUserId}`,
              userId: adminUserId,
              districtId,
              articleId: '',
              type: 'submission',
              eventKey: inKey,
              headline: 'New District Assigned',
              message: `${districtName} district has been assigned to you. You are now responsible for managing its news and reports.`,
              createdAt: nowIso,
              readByUserIds: [],
            });
          }
        }

        for (const districtId of removedDistricts) {
          const districtName = getDistrictName(districtId);
          const outKey = `unassign-out:${districtId}:${adminUserId}:${minuteBucket}`;
          if (
            !isDuplicateNotification([...pendingNotifs, ...notifications], {
              userId: adminUserId,
              articleId: '',
              districtId,
              type: 'submission',
              eventKey: outKey,
            })
          ) {
            pendingNotifs.push({
              id: `notif-sub-uout-${Date.now()}-${districtId}-${adminUserId}`,
              userId: adminUserId,
              districtId,
              articleId: '',
              type: 'submission',
              eventKey: outKey,
              headline: 'District Reassigned',
              message: `${districtName} district has been reassigned. You are no longer responsible for managing this district.`,
              createdAt: nowIso,
              readByUserIds: [],
            });
          }
        }

        if (pendingNotifs.length > 0) {
          const nextNotifs = [...pendingNotifs, ...notifications];
          if (mockApi.persistNotifications(nextNotifs)) {
            setNotifications(nextNotifs);
          }
        }
      }

      pushToast(
        'Assigned districts saved',
        `${target?.name ?? 'District Admin'} now manages ${normalized.length} ${
          normalized.length === 1 ? 'district' : 'districts'
        }.`,
        'success',
      );
      return { valid: true };
    },
    [users, currentUser, notifications, pushToast],
  );

  const reassignDistrict = useCallback(
    (districtId: string, newAdminUserId: string) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return { valid: false, error: authCheck.error };
      }
      const check = validateDistrictTransfer(
        users,
        districtId,
        newAdminUserId,
        OPERATIONAL_DISTRICTS.map((d) => d.id),
      );
      if (!check.valid || !check.targetUser || !check.districtId) {
        const error = check.error ?? 'District reassignment could not be completed.';
        pushToast('Reassignment blocked', error, 'error');
        return { valid: false, error };
      }
      const validDistrictId = check.districtId;
      const districtName = getDistrictName(validDistrictId);
      const previousAdmin = check.previousAdmin ?? null;
      const targetUser = check.targetUser;
      const targetAuth = mockApi.authorizeDistrictAssignment(currentUser, targetUser);
      if (!targetAuth.success) {
        pushToast('Action denied', targetAuth.error, 'error');
        return { valid: false, error: targetAuth.error };
      }

      const nextUsers = enforceExclusiveDistrictAssignments(
        transferDistrictAssignment(users, validDistrictId, newAdminUserId),
      );
      if (!mockApi.persistUsers(nextUsers)) {
        const error = 'Could not save district reassignment due to browser storage limits.';
        pushToast('Storage limit reached', error, 'error');
        return { valid: false, error };
      }
      setUsers(nextUsers);

      // Notify previous administrator (if any) and new administrator with exact titles & messages
      const nowIso = new Date().toISOString();
      const minuteBucket = nowIso.slice(0, 16);
      const pendingNotifs: AppNotification[] = [];
      if (previousAdmin) {
        const outKey = `transfer-out:${validDistrictId}:${previousAdmin.id}:${newAdminUserId}:${minuteBucket}`;
        if (
          !isDuplicateNotification(notifications, {
            userId: previousAdmin.id,
            articleId: '',
            districtId: validDistrictId,
            type: 'submission',
            eventKey: outKey,
          })
        ) {
          pendingNotifs.push({
            id: `notif-sub-tout-${Date.now()}-${previousAdmin.id}`,
            userId: previousAdmin.id,
            districtId: validDistrictId,
            articleId: '',
            type: 'submission',
            eventKey: outKey,
            headline: 'District Reassigned',
            message: `${districtName} district has been reassigned. You are no longer responsible for managing this district.`,
            createdAt: nowIso,
            readByUserIds: [],
          });
        }
      }
      const inKey = `transfer-in:${validDistrictId}:${previousAdmin?.id ?? 'unassigned'}:${newAdminUserId}:${minuteBucket}`;
      if (
        !isDuplicateNotification([...pendingNotifs, ...notifications], {
          userId: targetUser.id,
          articleId: '',
          districtId: validDistrictId,
          type: 'submission',
          eventKey: inKey,
        })
      ) {
        pendingNotifs.push({
          id: `notif-sub-tin-${Date.now()}-${targetUser.id}`,
          userId: targetUser.id,
          districtId: validDistrictId,
          articleId: '',
          type: 'submission',
          eventKey: inKey,
          headline: 'New District Assigned',
          message: `${districtName} district has been assigned to you. You are now responsible for managing its news and reports.`,
          createdAt: nowIso,
          readByUserIds: [],
        });
      }
      if (pendingNotifs.length > 0) {
        const nextNotifs = [...pendingNotifs, ...notifications];
        if (mockApi.persistNotifications(nextNotifs)) {
          setNotifications(nextNotifs);
        }
      }

      pushToast(
        previousAdmin ? 'District transferred' : 'District assigned',
        previousAdmin
          ? `${districtName} reassigned from ${previousAdmin.name} to ${targetUser.name}. All articles and reports preserved.`
          : `${districtName} assigned to ${targetUser.name}.`,
        'success',
      );
      return { valid: true };
    },
    [users, currentUser, notifications, pushToast],
  );

  const unassignDistrict = useCallback(
    (districtId: string) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return { valid: false, error: authCheck.error };
      }
      const previousAdmin = getAssignedAdminForDistrict(users, districtId);
      if (!previousAdmin) {
        return { valid: true };
      }
      const nextUsers = users.map((u) =>
        u.id === previousAdmin.id
          ? {
              ...u,
              assignedDistrictIds: u.assignedDistrictIds.filter((id) => id !== districtId),
            }
          : u,
      );
      if (!mockApi.persistUsers(nextUsers)) {
        const error = 'Could not save district unassignment due to browser storage limits.';
        pushToast('Storage limit reached', error, 'error');
        return { valid: false, error };
      }
      setUsers(nextUsers);

      // Notify only the previous administrator
      const nowIso = new Date().toISOString();
      const districtName = getDistrictName(districtId);
      const outKey = `unassign-out:${districtId}:${previousAdmin.id}:${nowIso.slice(0, 16)}`;
      if (
        !isDuplicateNotification(notifications, {
          userId: previousAdmin.id,
          articleId: '',
          districtId,
          type: 'submission',
          eventKey: outKey,
        })
      ) {
        const outNotif: AppNotification = {
          id: `notif-sub-uout-${Date.now()}-${districtId}-${previousAdmin.id}`,
          userId: previousAdmin.id,
          districtId,
          articleId: '',
          type: 'submission',
          eventKey: outKey,
          headline: 'District Reassigned',
          message: `${districtName} district has been reassigned. You are no longer responsible for managing this district.`,
          createdAt: nowIso,
          readByUserIds: [],
        };
        const nextNotifs = [outNotif, ...notifications];
        if (mockApi.persistNotifications(nextNotifs)) {
          setNotifications(nextNotifs);
        }
      }

      pushToast(
        'District unassigned',
        `${districtName} is now unassigned. Existing articles and reports remain preserved.`,
        'info',
      );
      return { valid: true };
    },
    [users, currentUser, notifications, pushToast],
  );

  const confirmDistrictReassignment = useCallback(
    (districtId: string, newAdminUserId: string) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return { valid: false, error: authCheck.error };
      }
      const normalizedDistrictId = (districtId ?? '').trim();
      if (!OPERATIONAL_DISTRICTS.some((d) => d.id === normalizedDistrictId)) {
        const error = 'Select a valid operational district.';
        pushToast('Reassignment blocked', error, 'error');
        return { valid: false, error };
      }
      const targetUser = users.find((u) => u.id === newAdminUserId);
      const targetAuth = mockApi.authorizeDistrictAssignment(currentUser, targetUser);
      if (!targetAuth.success || !targetUser) {
        const error = targetAuth.error ?? 'Only existing District Admin accounts can be assigned districts.';
        pushToast('Reassignment blocked', error, 'error');
        return { valid: false, error };
      }
      const previousAdmin = getAssignedAdminForDistrict(users, normalizedDistrictId);
      if (previousAdmin && previousAdmin.id === newAdminUserId) {
        const error = `${targetUser.name} is already assigned to ${getDistrictName(normalizedDistrictId)}.`;
        return { valid: false, error };
      }

      const nextUsers = enforceExclusiveDistrictAssignments(
        transferDistrictAssignment(users, normalizedDistrictId, newAdminUserId),
      );
      if (!mockApi.persistUsers(nextUsers)) {
        const error = 'Could not save district reassignment due to browser storage limits.';
        pushToast('Storage limit reached', error, 'error');
        return { valid: false, error };
      }
      setUsers(nextUsers);

      const nowIso = new Date().toISOString();
      const minuteBucket = nowIso.slice(0, 16);
      const districtName = getDistrictName(normalizedDistrictId);
      const pendingNotifs: AppNotification[] = [];

      if (previousAdmin) {
        const outKey = `transfer-out:${normalizedDistrictId}:${previousAdmin.id}:${newAdminUserId}:${minuteBucket}`;
        if (
          !isDuplicateNotification(notifications, {
            userId: previousAdmin.id,
            articleId: '',
            districtId: normalizedDistrictId,
            type: 'submission',
            eventKey: outKey,
          })
        ) {
          pendingNotifs.push({
            id: `notif-sub-tout-${Date.now()}-${previousAdmin.id}`,
            userId: previousAdmin.id,
            districtId: normalizedDistrictId,
            articleId: '',
            type: 'submission',
            eventKey: outKey,
            headline: 'District Reassigned',
            message: `${districtName} district has been reassigned. You are no longer responsible for managing this district.`,
            createdAt: nowIso,
            readByUserIds: [],
          });
        }
      }

      const inKey = `transfer-in:${normalizedDistrictId}:${previousAdmin?.id ?? 'unassigned'}:${newAdminUserId}:${minuteBucket}`;
      if (
        !isDuplicateNotification([...pendingNotifs, ...notifications], {
          userId: targetUser.id,
          articleId: '',
          districtId: normalizedDistrictId,
          type: 'submission',
          eventKey: inKey,
        })
      ) {
        pendingNotifs.push({
          id: `notif-sub-tin-${Date.now()}-${targetUser.id}`,
          userId: targetUser.id,
          districtId: normalizedDistrictId,
          articleId: '',
          type: 'submission',
          eventKey: inKey,
          headline: 'New District Assigned',
          message: `${districtName} district has been assigned to you. You are now responsible for managing its news and reports.`,
          createdAt: nowIso,
          readByUserIds: [],
        });
      }

      if (pendingNotifs.length > 0) {
        const nextNotifs = [...pendingNotifs, ...notifications];
        if (mockApi.persistNotifications(nextNotifs)) {
          setNotifications(nextNotifs);
        }
      }

      pushToast(
        previousAdmin ? 'District reassigned' : 'District admin assigned',
        previousAdmin
          ? `${districtName} has been reassigned from ${previousAdmin.name} to ${targetUser.name}.`
          : `${targetUser.name} is now assigned to ${districtName}.`,
        'success',
      );
      return { valid: true };
    },
    [users, currentUser, notifications, pushToast],
  );

  const updateBreakingNews = useCallback(
    (payload: { isActive: boolean; headline: string; articleId: string | null }) => {
      const authCheck = mockApi.authorizeSuperAdminAction(currentUser);
      if (!authCheck.success) {
        pushToast('Action denied', authCheck.error, 'error');
        return;
      }
      if (payload.isActive) {
        const linked = payload.articleId
          ? articles.find((a) => a.id === payload.articleId)
          : null;
        if (!linked || linked.status !== 'approved') {
          pushToast(
            'Action denied',
            'Breaking News can only be activated with an approved published article.',
            'error',
          );
          return;
        }
      }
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
    [currentUser, articles, pushToast],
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
      setReports(res.data.reports);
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
    allNotifications: notifications,
    reports,
    bookmarksByUser,
    userBookmarks,
    userSubscriptions,
    unreadNotificationCount,
    toggleLike,
    toggleBookmark,
    addComment,
    addReply,
    toggleSubscription,
    setDistrictSubscription,
    updateSubscriptionPreference,
    markNotificationRead,
    markAllNotificationsRead,
    submitArticle,
    updateArticle,
    submitArticleReport,
    markReportUnderReview,
    resolveReport,
    escalateReportToSuperAdmin,
    approveArticle,
    rejectArticle,
    removeArticle,
    toggleFeaturedArticle,
    toggleTopStoryArticle,
    updateUserAuthorPermission,
    assignDistricts,
    reassignDistrict,
    confirmDistrictReassignment,
    unassignDistrict,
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
