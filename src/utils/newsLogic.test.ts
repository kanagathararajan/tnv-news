import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sortArticles,
  filterArticles,
  getEstimatedReadTime,
  getFeaturedArticles,
  getTopStories,
  getTrendingArticles,
  getLatestDispatches,
  validateDistrictAssignment,
  canUserApproveDistrict,
  canUserSuperviseDistrict,
  formatKolkataDate,
} from './newsLogic';
import { Article, User } from '../types';

const makeArticle = (
  id: string,
  publishedAt: string,
  readTimeMinutes: number,
  category = 'Education',
  districtId = 'chennai',
  overrides: Partial<Article> = {},
): Article => ({
  id,
  title: `Article ${id}`,
  summary: 'Short summary',
  content: ['One two three four five six seven eight nine ten'],
  coverImage: '',
  imageCaption: '',
  districtId,
  category,
  authorId: 'a1',
  authorName: 'Author',
  authorDesignation: 'Reporter',
  publishedAt,
  submittedAt: publishedAt,
  readTimeMinutes,
  status: 'approved',
  isFeatured: false,
  isTopStory: false,
  likedByUserIds: [],
  likeEvents: [],
  likesBaseCount: 0,
  isFictionalDemo: true,
  ...overrides,
});

test('sortArticles supports Latest First, Oldest First, Shortest Read, Longest Read', () => {
  const a = makeArticle('a', '2026-10-12T10:00:00Z', 6);
  const b = makeArticle('b', '2026-12-20T10:00:00Z', 2);
  const c = makeArticle('c', '2026-11-05T10:00:00Z', 4);

  assert.deepEqual(sortArticles([a, b, c], 'latest').map((x) => x.id), ['b', 'c', 'a']);
  assert.deepEqual(sortArticles([a, b, c], 'oldest').map((x) => x.id), ['a', 'c', 'b']);
  assert.deepEqual(sortArticles([a, b, c], 'shortest').map((x) => x.id), ['b', 'c', 'a']);
  assert.deepEqual(sortArticles([a, b, c], 'longest').map((x) => x.id), ['a', 'c', 'b']);
});

test('getEstimatedReadTime computes fallback reading time when unset', () => {
  const words = Array.from({ length: 420 }, () => 'word').join(' ');
  const art = { readTimeMinutes: 0, summary: '', content: [words] };
  assert.equal(getEstimatedReadTime(art), 3);
  assert.equal(getEstimatedReadTime({ readTimeMinutes: 5, summary: '', content: [words] }), 5);
});

test('filterArticles combines category, month, year, and query filters', () => {
  const items = [
    makeArticle('nov-edu', '2026-11-15T08:00:00Z', 4, 'Education'),
    makeArticle('nov-health', '2026-11-18T08:00:00Z', 3, 'Healthcare'),
    makeArticle('dec-edu', '2026-12-02T08:00:00Z', 5, 'Education'),
    makeArticle('prev-yr', '2025-11-10T08:00:00Z', 4, 'Education'),
  ];

  const filtered = filterArticles(items, {
    category: 'Education',
    month: '10',
    year: '2026',
  });
  assert.deepEqual(filtered.map((x) => x.id), ['nov-edu']);

  const all = filterArticles(items, { category: 'All News', month: 'all', year: 'all' });
  assert.equal(all.length, 4);
});

test('Featured News and Top Stories are independent and strictly approved-only', () => {
  const items = [
    makeArticle('feat-only', '2026-12-21T10:00:00Z', 3, 'Education', 'chennai', {
      isFeatured: true,
      isTopStory: false,
    }),
    makeArticle('top-only', '2026-12-21T09:00:00Z', 4, 'Healthcare', 'madurai', {
      isFeatured: false,
      isTopStory: true,
    }),
    makeArticle('pending-both', '2026-12-21T11:00:00Z', 2, 'Sports', 'salem', {
      status: 'pending',
      isFeatured: true,
      isTopStory: true,
    }),
  ];

  assert.deepEqual(getFeaturedArticles(items).map((a) => a.id), ['feat-only']);
  assert.deepEqual(getTopStories(items).map((a) => a.id), ['top-only']);
});

test('getTrendingArticles ranks strictly by active 24h likes and breaks ties by publishedAt', () => {
  const now = new Date('2026-12-21T12:00:00Z');
  const hAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

  const items = [
    // Lifetime 500 likes, 0 recent likes -> excluded
    makeArticle('lifetime-only', hAgo(48), 3, 'Education', 'chennai', {
      likesBaseCount: 500,
      likeEvents: [{ userId: 'u1', likedAt: hAgo(25) }],
    }),
    // 2 recent likes, older publication
    makeArticle('tie-older', hAgo(10), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u1', likedAt: hAgo(2) },
        { userId: 'u2', likedAt: hAgo(23.5) },
      ],
    }),
    // 2 recent likes, newer publication -> wins tie
    makeArticle('tie-newer', hAgo(4), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u3', likedAt: hAgo(1) },
        { userId: 'u4', likedAt: hAgo(12) },
      ],
    }),
    // 3 recent likes -> #1
    makeArticle('top-recent', hAgo(30), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u5', likedAt: hAgo(0.5) },
        { userId: 'u6', likedAt: hAgo(5) },
        { userId: 'u7', likedAt: hAgo(18) },
        { userId: 'old', likedAt: hAgo(26) }, // ignored
      ],
    }),
    // Pending article with 5 likes -> excluded
    makeArticle('pending-hot', hAgo(1), 2, 'Sports', 'salem', {
      status: 'pending',
      likeEvents: [
        { userId: 'p1', likedAt: hAgo(0.1) },
        { userId: 'p2', likedAt: hAgo(0.2) },
      ],
    }),
  ];

  const ranked = getTrendingArticles(items, now);
  assert.deepEqual(
    ranked.map((a) => ({ id: a.id, count: a.recentLikeCount })),
    [
      { id: 'top-recent', count: 3 },
      { id: 'tie-newer', count: 2 },
      { id: 'tie-older', count: 2 },
    ],
  );
});

test('getLatestDispatches strictly uses rolling 24h publishedAt timestamp', () => {
  const now = new Date('2026-12-21T12:00:00Z');
  const hAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

  const items = [
    makeArticle('fresh-newest', hAgo(2), 3, 'Education', 'chennai', {
      submittedAt: hAgo(60), // old submission, fresh publication -> INCLUDED
    }),
    makeArticle('fresh-older', hAgo(20), 3),
    makeArticle('expired', hAgo(24.1), 3, 'Education', 'chennai', {
      submittedAt: hAgo(1), // recent submission, old publication -> EXCLUDED
    }),
    makeArticle('pending-fresh', hAgo(1), 3, 'Education', 'chennai', {
      status: 'pending',
    }),
  ];

  assert.deepEqual(getLatestDispatches(items, now).map((a) => a.id), [
    'fresh-newest',
    'fresh-older',
  ]);
  assert.deepEqual(
    getLatestDispatches([makeArticle('old-only', hAgo(30), 3)], now),
    [],
  );
});

test('district admin assignment rules block duplicate primary district', () => {
  const users: User[] = [
    {
      id: 'admin-a',
      name: 'Admin A',
      email: 'a@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'AA',
      avatarColor: '#176B3A',
      preferredDistrictIds: [],
      primaryDistrictId: 'chennai',
      secondaryDistrictId: 'coimbatore',
      joinedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'admin-b',
      name: 'Admin B',
      email: 'b@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'AB',
      avatarColor: '#176B3A',
      preferredDistrictIds: [],
      primaryDistrictId: 'coimbatore',
      secondaryDistrictId: 'chennai',
      joinedAt: '2026-01-01T00:00:00Z',
    },
  ];

  const duplicate = validateDistrictAssignment(users, 'admin-b', 'chennai', 'madurai');
  assert.equal(duplicate.valid, false);
  const identical = validateDistrictAssignment(users, 'admin-b', 'madurai', 'madurai');
  assert.equal(identical.valid, false);
  const ok = validateDistrictAssignment(users, 'admin-b', 'madurai', 'chennai');
  assert.equal(ok.valid, true);
});

test('primary vs secondary district permissions enforce approval boundary', () => {
  const adminA: User = {
    id: 'admin-a',
    name: 'Admin A',
    email: 'a@tnv.demo',
    role: 'district_admin',
    avatarInitials: 'AA',
    avatarColor: '#176B3A',
    preferredDistrictIds: [],
    primaryDistrictId: 'chennai',
    secondaryDistrictId: 'coimbatore',
    joinedAt: '2026-01-01T00:00:00Z',
  };

  assert.equal(canUserApproveDistrict(adminA, 'chennai'), true);
  assert.equal(canUserApproveDistrict(adminA, 'coimbatore'), false);
  assert.equal(canUserSuperviseDistrict(adminA, 'coimbatore'), true);
  assert.equal(canUserSuperviseDistrict(adminA, 'madurai'), false);
});

test('formatKolkataDate uses Asia/Kolkata timezone and compact format', () => {
  const utcEvening = new Date('2026-12-20T20:00:00Z');
  assert.equal(formatKolkataDate(utcEvening, false), 'Monday, December 21, 2026');
  assert.equal(formatKolkataDate(utcEvening, true), 'Mon, Dec 21, 2026');
});
