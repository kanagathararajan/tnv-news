import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAuthorActivitySummary,
  getDistrictAdminActivitySummary,
  getReaderActivitySummary,
  getSuperAdminActivitySummary,
} from './userActivity';
import {
  AppNotification,
  Article,
  ArticleComment,
  ArticleReport,
  BreakingNewsState,
  User,
} from '../types';

function makeUser(overrides: Partial<User>): User {
  return {
    id: 'u-1',
    name: 'Test User',
    email: 'test@tnvnews.demo',
    role: 'reader',
    avatarInitials: 'TU',
    avatarColor: '#064B2F',
    preferredDistrictIds: [],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeArticle(overrides: Partial<Article>): Article {
  return {
    id: 'art-1',
    title: 'Sample Article',
    summary: 'Summary',
    content: ['Body'],
    coverImage: 'https://example.com/img.jpg',
    imageCaption: 'Caption',
    districtId: 'chennai',
    category: 'Education',
    authorId: 'u-author',
    authorName: 'Author One',
    authorDesignation: 'Author',
    publishedAt: '2026-10-01T08:00:00Z',
    submittedAt: '2026-09-30T08:00:00Z',
    readTimeMinutes: 3,
    status: 'approved',
    isFeatured: false,
    isTopStory: false,
    likedByUserIds: [],
    likeEvents: [],
    likesBaseCount: 0,
    isFictionalDemo: true,
    ...overrides,
  };
}

function makeReport(overrides: Partial<ArticleReport>): ArticleReport {
  return {
    id: 'rpt-1',
    articleId: 'art-1',
    articleTitle: 'Sample Article',
    districtId: 'chennai',
    reporterUserId: 'u-reader',
    reporterName: 'Reader',
    reporterEmail: 'reader@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Duplicate news',
    explanation: 'Duplicate story.',
    submittedAt: '2026-10-02T10:00:00Z',
    status: 'new',
    ...overrides,
  };
}

test('Reader activity summary counts only approved saved/liked articles, comments+replies, and real lastActivityAt', () => {
  const reader = makeUser({ id: 'u-reader', role: 'reader' });
  const articles = [
    makeArticle({
      id: 'a1',
      status: 'approved',
      likedByUserIds: ['u-reader', 'other'],
      likeEvents: [{ userId: 'u-reader', likedAt: '2026-10-04T09:00:00Z' }],
    }),
    makeArticle({ id: 'a2', status: 'approved', likedByUserIds: ['other'] }),
    makeArticle({ id: 'a3', status: 'pending', likedByUserIds: ['u-reader'] }),
    makeArticle({ id: 'a4', status: 'removed', likedByUserIds: ['u-reader'] }),
  ];
  const bookmarksByUser = { 'u-reader': ['a1', 'a2', 'a3', 'missing-id'] };
  const comments: ArticleComment[] = [
    {
      id: 'c1',
      articleId: 'a1',
      authorId: 'u-reader',
      authorName: 'Reader',
      authorRole: 'reader',
      content: 'Great work',
      createdAt: '2026-10-03T10:00:00Z',
      replies: [
        {
          id: 'r1',
          authorId: 'other',
          authorName: 'Other',
          authorRole: 'reader',
          content: 'Thanks',
          createdAt: '2026-10-03T11:00:00Z',
        },
        {
          id: 'r2',
          authorId: 'u-reader',
          authorName: 'Reader',
          authorRole: 'reader',
          content: 'Welcome!',
          createdAt: '2026-10-05T12:00:00Z',
        },
      ],
    },
  ];

  const summary = getReaderActivitySummary(reader, articles, comments, bookmarksByUser);
  assert.deepEqual(summary, {
    articlesSaved: 2,
    articlesLiked: 1,
    commentsCount: 2,
    lastActivityAt: '2026-10-05T12:00:00Z',
  });
  assert.equal('totalArticlesWritten' in summary, false);
  assert.equal('publishedArticles' in summary, false);
  assert.equal('articlesRead' in summary, false);
});

test('Author activity summary excludes drafts, isolates by user ID, and computes real timestamps', () => {
  const author = makeUser({ id: 'u-author', role: 'volunteer_author' });
  const articles = [
    makeArticle({
      id: 'a1',
      status: 'approved',
      districtId: 'chennai',
      submittedAt: '2026-10-04T08:00:00Z',
      publishedAt: '2026-10-05T08:00:00Z',
    }),
    makeArticle({
      id: 'a2',
      status: 'pending',
      districtId: 'madurai',
      submittedAt: '2026-10-07T08:00:00Z',
    }),
    makeArticle({
      id: 'a3',
      status: 'rejected',
      districtId: 'chennai',
      submittedAt: '2026-10-06T08:00:00Z',
    }),
    makeArticle({ id: 'a4', status: 'draft', districtId: 'salem' }),
    makeArticle({
      id: 'a5',
      authorId: 'other-author',
      status: 'approved',
      districtId: 'coimbatore',
      publishedAt: '2026-11-01T08:00:00Z',
    }),
  ];
  const notifications: AppNotification[] = [
    {
      id: 'n-rej',
      userId: 'u-author',
      districtId: 'chennai',
      articleId: 'a3',
      headline: 'Article Rejected',
      message: 'Please revise sources.',
      createdAt: '2026-10-08T10:00:00Z',
      readByUserIds: [],
      type: 'moderation',
    },
  ];

  const summary = getAuthorActivitySummary(author, articles, notifications);
  assert.equal(summary.totalArticlesWritten, 3);
  assert.equal(summary.publishedArticles, 1);
  assert.equal(summary.pendingArticles, 1);
  assert.equal(summary.rejectedArticles, 1);
  assert.equal(summary.lastSubmittedAt, '2026-10-07T08:00:00Z');
  assert.equal(summary.lastApprovedAt, '2026-10-05T08:00:00Z');
  assert.equal(summary.lastRejectedAt, '2026-10-08T10:00:00Z');
  assert.equal(summary.lastActivityAt, '2026-10-08T10:00:00Z');
  assert.deepEqual(
    summary.recentArticles.map((r) => r.id),
    ['a2', 'a3', 'a1'],
  );
});

test('District Admin activity summary scopes counts and reportsOnArticles strictly to assigned districts', () => {
  const admin = makeUser({
    id: 'u-admin',
    role: 'district_admin',
    assignedDistrictIds: ['chennai', 'salem'],
  });
  const articles = [
    makeArticle({ id: 'a1', districtId: 'chennai', status: 'pending' }),
    makeArticle({ id: 'a2', districtId: 'salem', status: 'approved' }),
    makeArticle({ id: 'a3', districtId: 'chennai', status: 'rejected' }),
    makeArticle({ id: 'a4', districtId: 'madurai', status: 'pending' }),
    makeArticle({
      id: 'a5',
      districtId: 'chennai',
      status: 'removed',
      removedByUserId: 'u-admin',
      removedAt: '2026-10-08T12:00:00Z',
    }),
  ];
  const reports = [
    makeReport({ id: 'r1', districtId: 'chennai', status: 'new' }),
    makeReport({
      id: 'r2',
      districtId: 'salem',
      status: 'resolved',
      reviewedByUserId: 'u-admin',
      reviewedAt: '2026-10-09T12:00:00Z',
    }),
    makeReport({ id: 'r3', districtId: 'madurai', status: 'new' }),
  ];
  const notifications: AppNotification[] = [
    {
      id: 'n1',
      userId: 'u-admin',
      districtId: 'salem',
      articleId: '',
      headline: 'New District Assigned',
      message: 'You have been assigned to Salem.',
      createdAt: '2026-10-07T10:00:00Z',
      readByUserIds: [],
    },
    {
      id: 'n2',
      userId: 'u-admin',
      districtId: 'salem',
      articleId: 'a2',
      headline: 'Article Approved',
      message: 'Approved report.',
      createdAt: '2026-10-10T08:00:00Z',
      readByUserIds: [],
      type: 'moderation',
    },
    {
      id: 'n3',
      userId: 'other-user',
      districtId: 'madurai',
      articleId: '',
      headline: 'New District Assigned',
      message: 'Other admin assignment.',
      createdAt: '2026-10-11T10:00:00Z',
      readByUserIds: [],
    },
  ];

  const summary = getDistrictAdminActivitySummary(admin, articles, reports, notifications);
  assert.equal(summary.assignedDistrictsCount, 2);
  assert.deepEqual(summary.assignedDistrictNames, ['Chennai', 'Salem']);
  assert.equal(summary.pendingReviews, 1);
  assert.equal(summary.approvedArticles, 1);
  assert.equal(summary.rejectedArticles, 1);
  assert.equal(summary.reportsOnArticles, 2);
  assert.equal(summary.unresolvedReports, 1);
  assert.equal(summary.resolvedReports, 1);
  assert.equal(summary.lastReportReviewedAt, '2026-10-09T12:00:00Z');
  assert.equal(summary.lastApprovedAt, '2026-10-10T08:00:00Z');
  assert.equal(summary.lastRejectedAt, null);
  assert.equal(summary.lastActivityAt, '2026-10-10T08:00:00Z');
});

test('Super Admin activity summary computes platform counts, assigned districts, and real timestamps without permissions list', () => {
  const superAdmin = makeUser({
    id: 'u-super',
    name: 'Aravindhan B',
    role: 'super_admin',
  });
  const users = [
    superAdmin,
    makeUser({ id: 'u-r1', role: 'reader' }),
    makeUser({ id: 'u-a1', role: 'volunteer_author' }),
    makeUser({ id: 'u-d1', role: 'district_admin', assignedDistrictIds: ['chennai', 'salem'] }),
    makeUser({ id: 'u-d2', role: 'district_admin', assignedDistrictIds: ['salem', 'madurai'] }),
  ];
  const articles = [
    makeArticle({
      id: 'a1',
      status: 'removed',
      removedByUserId: 'u-super',
      removedByName: 'Aravindhan B',
      removedAt: '2026-10-10T09:00:00Z',
    }),
    makeArticle({ id: 'a2', status: 'draft' }),
  ];
  const reports = [
    makeReport({
      id: 'r1',
      status: 'resolved',
      reviewedByUserId: 'u-super',
      reviewedByName: 'Aravindhan B',
      reviewedAt: '2026-10-11T09:00:00Z',
    }),
  ];
  const notifications: AppNotification[] = [
    {
      id: 'n1',
      userId: 'u-d1',
      districtId: 'salem',
      articleId: '',
      headline: 'District Reassigned',
      message: 'Salem reassigned.',
      createdAt: '2026-10-12T09:00:00Z',
      readByUserIds: [],
    },
  ];
  const breakingNews: BreakingNewsState = {
    isActive: true,
    headline: 'Monsoon Alert',
    articleId: 'a1',
    updatedAt: '2026-10-13T09:00:00Z',
    updatedByName: 'Aravindhan B',
  };

  const summary = getSuperAdminActivitySummary(
    superAdmin,
    users,
    35,
    articles,
    reports,
    notifications,
    breakingNews,
  );
  assert.equal(summary.totalUsersManaged, 5);
  assert.equal(summary.totalArticles, 1);
  assert.equal(summary.assignedDistrictsCount, 3);
  assert.equal(summary.totalDistricts, 35);
  assert.equal(summary.totalReports, 1);
  assert.equal(summary.lastArticleModeratedAt, '2026-10-10T09:00:00Z');
  assert.equal(summary.lastReportReviewedAt, '2026-10-11T09:00:00Z');
  assert.equal(summary.lastDistrictAssignmentAt, '2026-10-12T09:00:00Z');
  assert.equal(summary.lastActivityAt, '2026-10-13T09:00:00Z');
  assert.equal('systemManagementPermissions' in summary, false);
});

test('Super Admin activity summary includes Featured and Top Story curation timestamps', () => {
  const superAdmin = makeUser({
    id: 'u-super',
    name: 'Aravindhan Balasubramanian',
    role: 'super_admin',
  });
  const articles = [
    makeArticle({
      id: 'a-feat',
      isFeatured: true,
      featuredBy: 'Aravindhan Balasubramanian',
      featuredAt: '2026-10-14T09:00:00Z',
      isTopStory: true,
      topStoryBy: 'Aravindhan Balasubramanian',
      topStoryAt: '2026-10-15T09:00:00Z',
    }),
  ];
  const emptyBreaking: BreakingNewsState = {
    isActive: false,
    headline: '',
    articleId: null,
    updatedAt: '',
    updatedByName: '',
  };
  const summary = getSuperAdminActivitySummary(
    superAdmin,
    [superAdmin],
    35,
    articles,
    [],
    [],
    emptyBreaking,
  );
  assert.equal(summary.administrativeActivitiesCount, 2);
  assert.equal(summary.lastArticleModeratedAt, '2026-10-15T09:00:00Z');
  assert.deepEqual(
    summary.recentActivities.map((a) => a.action),
    ['Added article to Top Stories', 'Added article to Featured News'],
  );
});
