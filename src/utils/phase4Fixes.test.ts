import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeArticlesById,
  filterArticles,
  formatShortDate,
  getAuthorizedBreakingNewsArticle,
  getAvailableYears,
  getFeaturedArticles,
  getKolkataYearMonth,
  getLatestDispatches,
  getRecentLikeCount,
  getTopStories,
  getTrendingArticles,
  sortArticles,
  sortArticlesByLatest,
} from './newsLogic';
import { Article, ArticleComment, BreakingNewsState, User } from '../types';
import { mockApi } from '../services/mockApi';

const makeArticle = (
  id: string,
  publishedAt: string,
  overrides: Partial<Article> = {},
): Article => ({
  id,
  title: `Headline ${id}`,
  summary: `Summary for ${id}`,
  content: ['Body paragraph for testing purposes.'],
  coverImage: '',
  imageCaption: '',
  districtId: 'chennai',
  category: 'Education',
  authorId: 'auth-1',
  authorName: 'Karthik Raman',
  authorDesignation: 'Volunteer Reporter',
  publishedAt,
  submittedAt: publishedAt,
  readTimeMinutes: 4,
  status: 'approved',
  isFeatured: false,
  isTopStory: false,
  likedByUserIds: [],
  likeEvents: [],
  likesBaseCount: 0,
  isFictionalDemo: true,
  ...overrides,
});

const districtMap: Record<string, string> = {
  chennai: 'Chennai',
  coimbatore: 'Coimbatore',
  madurai: 'Madurai',
  nilgiris: 'The Nilgiris',
  statewide: 'Tamil Nadu (Statewide)',
};

const resolveDistrict = (id: string) => districtMap[id] ?? id;

test('Phase 4 / Trending: strictly rolling 24h likes only, ignores comments/future/invalid/duplicate events and unapproved articles', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const h = (offsetHours: number) => new Date(now.getTime() + offsetHours * 3_600_000).toISOString();

  const comments: ArticleComment[] = [
    {
      id: 'c1',
      articleId: 'comments-only',
      authorId: 'u1',
      authorName: 'Reader',
      authorRole: 'reader',
      content: 'Many comments should not trigger trending',
      createdAt: h(-1),
      replies: [
        {
          id: 'r1',
          authorId: 'u2',
          authorName: 'Reader 2',
          authorRole: 'reader',
          content: 'Reply',
          createdAt: h(-0.5),
        },
      ],
    },
  ];

  const items: Article[] = [
    makeArticle('comments-only', h(-5), { likesBaseCount: 999 }),
    makeArticle('future-and-invalid-likes', h(-3), {
      likeEvents: [
        { userId: 'u1', likedAt: h(2) }, // future -> ignored
        { userId: 'u2', likedAt: 'not-a-date' }, // invalid -> ignored
        { userId: 'u3', likedAt: h(-24.01) }, // expired -> ignored
      ],
    }),
    makeArticle('dup-user-likes', h(-6), {
      likeEvents: [
        { userId: 'u1', likedAt: h(-1) },
        { userId: 'u1', likedAt: h(-2) }, // same user duplicated -> counted once
      ],
    }),
    makeArticle('tie-a', h(-4), {
      likeEvents: [{ userId: 'u5', likedAt: h(-1) }],
    }),
    makeArticle('tie-b', h(-4), {
      likeEvents: [{ userId: 'u6', likedAt: h(-1) }],
    }),
    makeArticle('two-likes', h(-30), {
      likeEvents: [
        { userId: 'u7', likedAt: h(-2) },
        { userId: 'u8', likedAt: h(-23.9) },
      ],
    }),
    makeArticle('removed-hot', h(-1), {
      status: 'removed',
      likeEvents: [
        { userId: 'u9', likedAt: h(-0.5) },
        { userId: 'u10', likedAt: h(-0.4) },
        { userId: 'u11', likedAt: h(-0.3) },
      ],
    }),
    makeArticle('draft-hot', h(-1), {
      status: 'draft',
      likeEvents: [{ userId: 'u12', likedAt: h(-0.5) }],
    }),
    makeArticle('rejected-hot', h(-1), {
      status: 'rejected',
      likeEvents: [{ userId: 'u13', likedAt: h(-0.5) }],
    }),
  ];

  // Duplicate article entry should never produce duplicates in output
  items.push({ ...items[5] });

  assert.equal(getRecentLikeCount(items[2], now), 1);

  const ranked = getTrendingArticles(items, now, comments);
  assert.deepEqual(
    ranked.map((a) => ({ id: a.id, recent: a.recentLikeCount })),
    [
      { id: 'two-likes', recent: 2 },
      { id: 'tie-a', recent: 1 },
      { id: 'tie-b', recent: 1 },
      { id: 'dup-user-likes', recent: 1 },
    ],
  );
});

test('Phase 4 / Latest Dispatches: uses publishedAt only, excludes invalid/future/unpublished, and deduplicates', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const h = (offsetHours: number) => new Date(now.getTime() + offsetHours * 3_600_000).toISOString();

  const items: Article[] = [
    makeArticle('valid-new', h(-2), { submittedAt: h(-100) }),
    makeArticle('valid-new', h(-2), { submittedAt: h(-100) }), // duplicate id
    makeArticle('valid-old', h(-23.5)),
    makeArticle('expired-pub', h(-24.5), { submittedAt: h(-1) }),
    makeArticle('future-pub', h(3)),
    makeArticle('missing-pub', ''),
    makeArticle('invalid-pub', 'invalid-timestamp'),
    makeArticle('removed-new', h(-1), { status: 'removed' }),
    makeArticle('pending-new', h(-1), { status: 'pending' }),
  ];

  assert.deepEqual(
    getLatestDispatches(items, now).map((a) => a.id),
    ['valid-new', 'valid-old'],
  );
});

test('Phase 4 / Featured & Top Stories: independent, overlap allowed, approved-only, deduped, Super Admin gated', () => {
  const items: Article[] = [
    makeArticle('both', '2026-12-24T10:00:00Z', { isFeatured: true, isTopStory: true }),
    makeArticle('both', '2026-12-24T10:00:00Z', { isFeatured: true, isTopStory: true }),
    makeArticle('feat', '2026-12-23T10:00:00Z', { isFeatured: true, isTopStory: false }),
    makeArticle('top', '2026-12-22T10:00:00Z', { isFeatured: false, isTopStory: true }),
    makeArticle('removed-both', '2026-12-24T11:00:00Z', {
      status: 'removed',
      isFeatured: true,
      isTopStory: true,
    }),
    makeArticle('rejected-both', '2026-12-24T11:00:00Z', {
      status: 'rejected',
      isFeatured: true,
      isTopStory: true,
    }),
  ];

  assert.deepEqual(getFeaturedArticles(items).map((a) => a.id), ['both', 'feat']);
  assert.deepEqual(getTopStories(items).map((a) => a.id), ['both', 'top']);

  const superAdmin: User = {
    id: 'sa-1',
    name: 'Super Admin',
    email: 'sa@tnv.demo',
    role: 'super_admin',
    avatarInitials: 'SA',
    avatarColor: '#064B2F',
    preferredDistrictIds: [],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const districtAdmin: User = { ...superAdmin, id: 'da-1', role: 'district_admin' };
  const author: User = { ...superAdmin, id: 'au-1', role: 'volunteer_author' };
  const reader: User = { ...superAdmin, id: 'rd-1', role: 'reader' };

  assert.equal(mockApi.authorizeSuperAdminAction(superAdmin).success, true);
  assert.equal(mockApi.authorizeSuperAdminAction(districtAdmin).success, false);
  assert.equal(mockApi.authorizeSuperAdminAction(author).success, false);
  assert.equal(mockApi.authorizeSuperAdminAction(reader).success, false);
  assert.equal(mockApi.authorizeSuperAdminAction(null).success, false);
});

test('Phase 4 / Breaking News: authorized approved article only, no fallback, immediate hide when deactivated or removed', () => {
  const approvedLive = makeArticle('live-ok', '2026-12-24T09:00:00Z', { isLiveUpdate: true });
  const removedLive = makeArticle('live-removed', '2026-12-24T10:00:00Z', {
    status: 'removed',
    isLiveUpdate: true,
  });

  const activeValid: BreakingNewsState = {
    isActive: true,
    headline: 'Alert',
    articleId: 'live-ok',
    updatedAt: '2026-12-24T10:00:00Z',
    updatedByName: 'Super Admin',
  };
  const activeRemoved: BreakingNewsState = { ...activeValid, articleId: 'live-removed' };
  const activeNoId: BreakingNewsState = { ...activeValid, articleId: null };
  const inactive: BreakingNewsState = { ...activeValid, isActive: false };

  assert.equal(getAuthorizedBreakingNewsArticle(activeValid, [approvedLive, removedLive])?.id, 'live-ok');
  assert.equal(getAuthorizedBreakingNewsArticle(activeRemoved, [approvedLive, removedLive]), null);
  assert.equal(getAuthorizedBreakingNewsArticle(activeNoId, [approvedLive, removedLive]), null);
  assert.equal(getAuthorizedBreakingNewsArticle(inactive, [approvedLive, removedLive]), null);
});

test('Phase 4 / IST (Asia/Kolkata) year-boundary month filtering, available years, and formatted dates', () => {
  // 2025-12-31T20:30:00Z === 2026-01-01 02:00:00 IST (January 2026!)
  const borderArticle = makeArticle('ist-jan-2026', '2025-12-31T20:30:00Z');
  // 2025-12-31T18:00:00Z === 2025-12-31 23:30:00 IST (December 2025!)
  const decArticle = makeArticle('ist-dec-2025', '2025-12-31T18:00:00Z');

  assert.deepEqual(getKolkataYearMonth(borderArticle.publishedAt), { year: 2026, month: 0 });
  assert.deepEqual(getKolkataYearMonth(decArticle.publishedAt), { year: 2025, month: 11 });
  assert.equal(getKolkataYearMonth('invalid'), null);
  assert.equal(getKolkataYearMonth(''), null);

  assert.deepEqual(getAvailableYears([borderArticle, decArticle]), ['2026', '2025']);

  assert.deepEqual(
    filterArticles([borderArticle, decArticle], { month: '0', year: '2026' }).map((a) => a.id),
    ['ist-jan-2026'],
  );
  assert.deepEqual(
    filterArticles([borderArticle, decArticle], { month: '11', year: '2025' }).map((a) => a.id),
    ['ist-dec-2025'],
  );

  // Display date uses IST so 2025-12-31T20:30:00Z formats as 1 Jan 2026
  const formatted = formatShortDate(borderArticle.publishedAt);
  assert.match(formatted, /1\s+Jan\s+2026/);
});

test('Phase 4 / Search & Filtering: case-insensitive, trimmed, partial, district, Disaster & Relief alias, clear & no-results', () => {
  const items: Article[] = [
    makeArticle('a1', '2026-11-10T06:00:00Z', {
      title: 'Marina Beach Coastal Clean-Up Drive',
      districtId: 'chennai',
      category: 'Environment',
    }),
    makeArticle('a2', '2026-11-15T06:00:00Z', {
      title: 'Flood Relief Camp Opened in Nilgiris',
      districtId: 'nilgiris',
      category: 'Natural Disasters',
    }),
    makeArticle('a2', '2026-11-15T06:00:00Z', {
      title: 'Flood Relief Camp Opened in Nilgiris',
      districtId: 'nilgiris',
      category: 'Natural Disasters',
    }),
    makeArticle('a3', '2026-12-01T06:00:00Z', {
      title: 'Statewide Youth Blood Donation Week',
      districtId: 'statewide',
      category: 'Healthcare',
    }),
  ];

  // Whitespace + case-insensitive partial title
  assert.deepEqual(
    filterArticles(items, { query: '  mArInA  ' }, resolveDistrict).map((a) => a.id),
    ['a1'],
  );
  // District name search
  assert.deepEqual(
    filterArticles(items, { query: 'nilgiris' }, resolveDistrict).map((a) => a.id),
    ['a2'],
  );
  // Category alias search & filter ('Disaster & Relief' <-> 'Natural Disasters')
  assert.deepEqual(
    filterArticles(items, { query: 'disaster & relief' }, resolveDistrict).map((a) => a.id),
    ['a2'],
  );
  assert.deepEqual(
    filterArticles(items, { category: 'Disaster & Relief' }, resolveDistrict).map((a) => a.id),
    ['a2'],
  );
  // Combined category + month + year + query
  assert.deepEqual(
    filterArticles(
      items,
      { category: 'Natural Disasters', month: '10', year: '2026', query: 'relief' },
      resolveDistrict,
    ).map((a) => a.id),
    ['a2'],
  );
  // No results
  assert.deepEqual(
    filterArticles(items, { query: 'zzzz-nonexistent' }, resolveDistrict),
    [],
  );
  // Cleared / whitespace-only query returns all deduplicated items
  assert.deepEqual(
    filterArticles(items, { query: '   ' }, resolveDistrict).map((a) => a.id),
    ['a1', 'a2', 'a3'],
  );
});

test('Phase 4 / Sorting & Deduplication: all 4 sort options handle invalid/missing timestamps safely', () => {
  const items: Article[] = [
    makeArticle('bad-date', 'not-valid', { readTimeMinutes: 10 }),
    makeArticle('missing-date', '', { readTimeMinutes: 1 }),
    makeArticle('old-long', '2026-01-01T00:00:00Z', { readTimeMinutes: 8 }),
    makeArticle('new-short', '2026-12-20T00:00:00Z', { readTimeMinutes: 2 }),
    makeArticle('new-short', '2026-12-20T00:00:00Z', { readTimeMinutes: 2 }),
  ];

  assert.deepEqual(dedupeArticlesById(items).length, 4);
  assert.deepEqual(
    sortArticlesByLatest(items).map((a) => a.id),
    ['new-short', 'old-long', 'bad-date', 'missing-date'],
  );
  assert.deepEqual(
    sortArticles(items, 'latest').map((a) => a.id),
    ['new-short', 'old-long', 'bad-date', 'missing-date'],
  );
  assert.deepEqual(
    sortArticles(items, 'oldest').map((a) => a.id),
    ['old-long', 'new-short', 'bad-date', 'missing-date'],
  );
  assert.deepEqual(
    sortArticles(items, 'shortest').map((a) => a.id),
    ['missing-date', 'new-short', 'old-long', 'bad-date'],
  );
  assert.deepEqual(
    sortArticles(items, 'longest').map((a) => a.id),
    ['bad-date', 'old-long', 'new-short', 'missing-date'],
  );
});
