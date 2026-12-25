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
  getAssignedAdminForDistrict,
  enforceExclusiveDistrictAssignments,
  transferDistrictAssignment,
  getDistrictCoverageSummary,
  getDistrictAssignmentSummary,
  sortDistrictCoverageByPriority,
  canUserApproveDistrict,
  canUserWriteArticles,
  canUserEditArticle,
  canUserModerateArticle,
  migrateUserRecord,
  formatKolkataDate,
} from './newsLogic';
import { Article, ArticleComment, ArticleReport, District, User } from '../types';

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

test('getTrendingArticles ranks strictly by 24h likes then publishedAt (comments excluded)', () => {
  const now = new Date('2026-12-21T12:00:00Z');
  const hAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();

  const makeComment = (
    id: string,
    articleId: string,
    replyCount = 0,
  ): ArticleComment => ({
    id,
    articleId,
    authorId: 'u1',
    authorName: 'Reader',
    authorRole: 'reader',
    content: 'Thoughtful report.',
    createdAt: hAgo(3),
    replies: Array.from({ length: replyCount }, (_, idx) => ({
      id: `${id}-r${idx}`,
      authorId: 'u2',
      authorName: 'Reply User',
      authorRole: 'reader',
      content: 'Agreed.',
      createdAt: hAgo(1),
    })),
  });

  const items = [
    // Lifetime 500 likes, 0 recent likes, 0 comments -> excluded
    makeArticle('lifetime-only', hAgo(48), 3, 'Education', 'chennai', {
      likesBaseCount: 500,
      likeEvents: [{ userId: 'u1', likedAt: hAgo(25) }],
    }),
    // 0 recent likes, 2 comments -> EXCLUDED (comments do not qualify an article)
    makeArticle('discussed-only', hAgo(40), 3, 'Education', 'chennai', {
      likeEvents: [{ userId: 'old', likedAt: hAgo(30) }],
    }),
    // 2 recent likes, 0 comments, newer publication -> beats older article with same likes even with fewer comments
    makeArticle('tie-newer', hAgo(4), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u3', likedAt: hAgo(1) },
        { userId: 'u4', likedAt: hAgo(12) },
      ],
    }),
    // 2 recent likes, 3 total comments (1 top-level + 2 replies), older pub -> ranked below tie-newer
    makeArticle('tie-older-more-comments', hAgo(10), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u1', likedAt: hAgo(2) },
        { userId: 'u2', likedAt: hAgo(23.5) },
      ],
    }),
    // 3 recent likes, 0 comments -> #1 because 24h likes lead ranking
    makeArticle('top-recent', hAgo(30), 3, 'Education', 'chennai', {
      likeEvents: [
        { userId: 'u5', likedAt: hAgo(0.5) },
        { userId: 'u6', likedAt: hAgo(5) },
        { userId: 'u7', likedAt: hAgo(18) },
        { userId: 'old', likedAt: hAgo(26) }, // ignored
      ],
    }),
    // Pending article with likes and comments -> excluded
    makeArticle('pending-hot', hAgo(1), 2, 'Sports', 'salem', {
      status: 'pending',
      likeEvents: [
        { userId: 'p1', likedAt: hAgo(0.1) },
        { userId: 'p2', likedAt: hAgo(0.2) },
      ],
    }),
  ];

  const comments: ArticleComment[] = [
    makeComment('c1', 'tie-older-more-comments', 2), // 3 total
    makeComment('c2', 'discussed-only', 1), // 2 total
    makeComment('c3', 'pending-hot', 5), // ignored
  ];

  const ranked = getTrendingArticles(items, now, comments);
  assert.deepEqual(
    ranked.map((a) => ({
      id: a.id,
      likes: a.recentLikeCount,
      comments: a.commentCount,
    })),
    [
      { id: 'top-recent', likes: 3, comments: 0 },
      { id: 'tie-newer', likes: 2, comments: 0 },
      { id: 'tie-older-more-comments', likes: 2, comments: 3 },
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

test('strict 1-to-many district assignment rejects duplicate ownership across admins', () => {
  const users: User[] = [
    {
      id: 'admin-a',
      name: 'Priya Narayanan',
      email: 'a@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'PN',
      avatarColor: '#176B3A',
      preferredDistrictIds: [],
      assignedDistrictIds: ['chennai', 'salem'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'admin-b',
      name: 'Senthil Kumar',
      email: 'b@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'SK',
      avatarColor: '#176B3A',
      preferredDistrictIds: [],
      assignedDistrictIds: ['coimbatore'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
  ];

  // Empty assignment rejected
  assert.equal(validateDistrictAssignment(users, 'admin-b', []).valid, false);
  // Unknown user rejected
  assert.equal(validateDistrictAssignment(users, 'missing-id', ['vellore']).valid, false);
  // Invalid district rejected when list is supplied
  assert.equal(
    validateDistrictAssignment(users, 'admin-b', ['not-a-district'], ['chennai', 'coimbatore', 'vellore']).valid,
    false,
  );
  // Assigning a district owned by another admin is STRICTLY rejected with conflicts
  const conflict = validateDistrictAssignment(
    users,
    'admin-b',
    ['coimbatore', 'chennai'],
    ['chennai', 'coimbatore', 'salem', 'vellore'],
  );
  assert.equal(conflict.valid, false);
  assert.equal(conflict.conflicts?.length, 1);
  assert.deepEqual(conflict.conflicts?.[0], {
    districtId: 'chennai',
    currentAdminId: 'admin-a',
    currentAdminName: 'Priya Narayanan',
  });

  // Multiple unassigned/currently-owned districts are allowed & deduplicated
  const ok = validateDistrictAssignment(
    users,
    'admin-b',
    ['coimbatore', 'vellore', 'coimbatore'],
    ['chennai', 'coimbatore', 'salem', 'vellore'],
  );
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.normalizedDistrictIds, ['coimbatore', 'vellore']);

  // Single owner lookup
  assert.equal(getAssignedAdminForDistrict(users, 'chennai')?.id, 'admin-a');
  assert.equal(getAssignedAdminForDistrict(users, 'vellore'), null);
});

test('enforceExclusiveDistrictAssignments reconciles overlapping legacy records without deleting users', () => {
  const legacy: User[] = [
    {
      id: 'admin-a',
      name: 'Priya',
      email: 'a@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'PN',
      avatarColor: '#064B2F',
      preferredDistrictIds: [],
      assignedDistrictIds: ['chennai', 'coimbatore'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'admin-b',
      name: 'Senthil',
      email: 'b@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'SK',
      avatarColor: '#064B2F',
      preferredDistrictIds: [],
      assignedDistrictIds: ['coimbatore', 'madurai'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
  ];

  const reconciled = enforceExclusiveDistrictAssignments(legacy);
  assert.equal(reconciled.length, 2);
  assert.deepEqual(reconciled[0].assignedDistrictIds, ['chennai', 'coimbatore']);
  assert.deepEqual(reconciled[1].assignedDistrictIds, ['madurai']);
});

test('transferDistrictAssignment requires removing an existing assignment first and preserves other districts', () => {
  const users: User[] = [
    {
      id: 'admin-a',
      name: 'Priya',
      email: 'a@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'PN',
      avatarColor: '#064B2F',
      preferredDistrictIds: [],
      assignedDistrictIds: ['chennai', 'salem'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'admin-b',
      name: 'Senthil',
      email: 'b@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'SK',
      avatarColor: '#064B2F',
      preferredDistrictIds: [],
      assignedDistrictIds: ['coimbatore'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
  ];

  // Direct transfer without removing existing assignment is blocked (no-op)
  const blocked = transferDistrictAssignment(users, 'chennai', 'admin-b');
  assert.deepEqual(blocked[0].assignedDistrictIds, ['chennai', 'salem']);
  assert.deepEqual(blocked[1].assignedDistrictIds, ['coimbatore']);
  assert.equal(getAssignedAdminForDistrict(blocked, 'chennai')?.id, 'admin-a');

  // Remove first, then assign to admin-b
  const afterRemove = users.map((u) =>
    u.id === 'admin-a'
      ? { ...u, assignedDistrictIds: u.assignedDistrictIds.filter((id) => id !== 'chennai') }
      : u,
  );
  const updated = transferDistrictAssignment(afterRemove, 'chennai', 'admin-b');
  assert.deepEqual(updated[0].assignedDistrictIds, ['salem']);
  assert.deepEqual(updated[1].assignedDistrictIds, ['coimbatore', 'chennai']);
  assert.equal(getAssignedAdminForDistrict(updated, 'chennai')?.id, 'admin-b');
});

test('getDistrictCoverageSummary computes assigned/unassigned status, excludes drafts, and counts unresolved reports', () => {
  const districts: District[] = [
    { id: 'chennai', name: 'Chennai', slug: 'chennai', region: 'North', isGeneral: false, description: 'Chennai district' },
    { id: 'vellore', name: 'Vellore', slug: 'vellore', region: 'North', isGeneral: false, description: 'Vellore district' },
    { id: 'general-tn', name: "What's Happening in TN", slug: 'general-tn', region: 'Statewide', isGeneral: true, description: 'Statewide news' },
  ];
  const users: User[] = [
    {
      id: 'admin-a',
      name: 'Priya',
      email: 'a@tnv.demo',
      role: 'district_admin',
      avatarInitials: 'PN',
      avatarColor: '#064B2F',
      preferredDistrictIds: [],
      assignedDistrictIds: ['chennai'],
      joinedAt: '2026-01-01T00:00:00Z',
    },
  ];
  const articles: Article[] = [
    makeArticle('c1', '2026-12-20T00:00:00Z', 3, 'Education', 'chennai', { status: 'pending' }),
    makeArticle('v1', '2026-12-20T00:00:00Z', 3, 'Education', 'vellore', { status: 'pending' }),
    makeArticle('v-draft', '2026-12-20T00:00:00Z', 3, 'Education', 'vellore', { status: 'draft' }),
  ];
  const reports: ArticleReport[] = [
    {
      id: 'r1',
      articleId: 'c1',
      articleTitle: 'Art c1',
      districtId: 'chennai',
      reporterUserId: 'u1',
      reporterName: 'R1',
      reporterEmail: 'r1@example.com',
      reporterIsAnonymous: false,
      reason: 'False or inaccurate information',
      explanation: 'Check figure.',
      submittedAt: '2026-12-20T00:00:00Z',
      status: 'new',
    },
    {
      id: 'r2',
      articleId: 'c1',
      articleTitle: 'Art c1',
      districtId: 'chennai',
      reporterUserId: 'u2',
      reporterName: 'R2',
      reporterEmail: 'r2@example.com',
      reporterIsAnonymous: false,
      reason: 'Other',
      explanation: 'Already fixed.',
      submittedAt: '2026-12-19T00:00:00Z',
      status: 'resolved',
    },
    {
      id: 'r3',
      articleId: 'v1',
      articleTitle: 'Art v1',
      districtId: 'vellore',
      reporterUserId: 'u3',
      reporterName: 'R3',
      reporterEmail: 'r3@example.com',
      reporterIsAnonymous: false,
      reason: 'Misleading headline or content',
      explanation: 'Verify quote.',
      submittedAt: '2026-12-20T00:00:00Z',
      status: 'under_review',
    },
  ];

  const rows = getDistrictCoverageSummary(districts, users, articles, reports);
  assert.equal(rows.length, 2); // general-tn excluded
  const chennai = rows.find((r) => r.districtId === 'chennai')!;
  const vellore = rows.find((r) => r.districtId === 'vellore')!;

  assert.equal(chennai.status, 'assigned');
  assert.equal(chennai.assignedAdmin?.id, 'admin-a');
  assert.equal(chennai.pendingArticlesCount, 1);
  assert.equal(chennai.unresolvedReportsCount, 1);

  assert.equal(vellore.status, 'unassigned');
  assert.equal(vellore.assignedAdmin, null);
  assert.equal(vellore.pendingArticlesCount, 1); // draft excluded
  assert.equal(vellore.unresolvedReportsCount, 1);
});

test('all assigned districts carry equal approval permissions and unassigned districts are denied', () => {
  const adminA: User = {
    id: 'admin-a',
    name: 'Priya Narayanan',
    email: 'a@tnv.demo',
    role: 'district_admin',
    avatarInitials: 'PN',
    avatarColor: '#176B3A',
    preferredDistrictIds: [],
    assignedDistrictIds: ['chennai', 'coimbatore', 'madurai', 'salem'],
    joinedAt: '2026-01-01T00:00:00Z',
  };

  assert.equal(canUserApproveDistrict(adminA, 'chennai'), true);
  assert.equal(canUserApproveDistrict(adminA, 'coimbatore'), true);
  assert.equal(canUserApproveDistrict(adminA, 'madurai'), true);
  assert.equal(canUserApproveDistrict(adminA, 'salem'), true);
  assert.equal(canUserApproveDistrict(adminA, 'vellore'), false);
});

test('only Authors (or Super Admin with explicit Author grant) can write/edit articles and self-approval is blocked', () => {
  const reader: User = {
    id: 'r1',
    name: 'Reader',
    email: 'r@tnv.demo',
    role: 'reader',
    avatarInitials: 'RE',
    avatarColor: '#064B2F',
    preferredDistrictIds: [],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const author: User = { ...reader, id: 'au1', role: 'volunteer_author' };
  const admin: User = {
    ...reader,
    id: 'ad1',
    role: 'district_admin',
    assignedDistrictIds: ['chennai'],
  };
  const superNoAuthor: User = { ...reader, id: 'sa1', role: 'super_admin', hasAuthorPermission: false };
  const superWithAuthor: User = { ...reader, id: 'sa2', role: 'super_admin', hasAuthorPermission: true };

  assert.equal(canUserWriteArticles(reader), false);
  assert.equal(canUserWriteArticles(admin), false);
  assert.equal(canUserWriteArticles(superNoAuthor), false);
  assert.equal(canUserWriteArticles(superWithAuthor), false);
  assert.equal(canUserWriteArticles(author), true);

  // Edit checks
  assert.equal(canUserEditArticle(superWithAuthor, { authorId: 'sa2', status: 'pending' }), false);
  assert.equal(canUserEditArticle(author, { authorId: 'au1', status: 'draft' }), true);
  assert.equal(canUserEditArticle(author, { authorId: 'au1', status: 'pending' }), true);
  assert.equal(canUserEditArticle(author, { authorId: 'au1', status: 'rejected' }), true);
  assert.equal(canUserEditArticle(author, { authorId: 'au1', status: 'approved' }), false);
  assert.equal(canUserEditArticle(admin, { authorId: 'ad1', status: 'pending' }), false);

  // Cannot moderate own submission or private draft
  assert.equal(canUserModerateArticle(superWithAuthor, { districtId: 'chennai', authorId: 'sa2' }), false);
  assert.equal(canUserModerateArticle(admin, { districtId: 'chennai', authorId: 'au1', status: 'draft' }), false);
  assert.equal(canUserModerateArticle(admin, { districtId: 'chennai', authorId: 'au1', status: 'pending' }), true);
});

test('migrateUserRecord safely converts legacy primary/secondary fields into assignedDistrictIds', () => {
  const migrated = migrateUserRecord({
    id: 'legacy-admin',
    name: 'Legacy Admin',
    email: 'legacy@tnv.demo',
    role: 'district_admin',
    avatarInitials: 'LA',
    avatarColor: '#064B2F',
    preferredDistrictIds: ['chennai'],
    primaryDistrictId: 'chennai',
    secondaryDistrictId: 'coimbatore',
    joinedAt: '2026-01-01T00:00:00Z',
  });
  assert.deepEqual(migrated.assignedDistrictIds, ['chennai', 'coimbatore']);
  assert.equal('primaryDistrictId' in migrated, false);
  assert.equal('secondaryDistrictId' in migrated, false);
});

test('formatKolkataDate uses Asia/Kolkata timezone and compact format', () => {
  const utcEvening = new Date('2026-12-20T20:00:00Z');
  assert.equal(formatKolkataDate(utcEvening, false), 'Monday, December 21, 2026');
  assert.equal(formatKolkataDate(utcEvening, true), 'Mon, Dec 21, 2026');
});

test('getDistrictAssignmentSummary computes dynamic unassigned counts and prioritizes reports, pending moderation, then other unassigned', () => {
  const admin: User = {
    id: 'admin-1',
    name: 'Priya',
    email: 'priya@tnv.demo',
    role: 'district_admin',
    avatarInitials: 'PN',
    avatarColor: '#064B2F',
    preferredDistrictIds: [],
    assignedDistrictIds: ['chennai'],
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const rows = [
    {
      districtId: 'ariyalur',
      districtName: 'Ariyalur',
      region: 'Central' as const,
      assignedAdmin: null,
      status: 'unassigned' as const,
      pendingArticlesCount: 0,
      unresolvedReportsCount: 0,
    },
    {
      districtId: 'chennai',
      districtName: 'Chennai',
      region: 'North' as const,
      assignedAdmin: admin,
      status: 'assigned' as const,
      pendingArticlesCount: 2,
      unresolvedReportsCount: 3,
    },
    {
      districtId: 'erode',
      districtName: 'Erode',
      region: 'West' as const,
      assignedAdmin: null,
      status: 'unassigned' as const,
      pendingArticlesCount: 2,
      unresolvedReportsCount: 0,
    },
    {
      districtId: 'vellore',
      districtName: 'Vellore',
      region: 'North' as const,
      assignedAdmin: null,
      status: 'unassigned' as const,
      pendingArticlesCount: 0,
      unresolvedReportsCount: 0,
    },
    {
      districtId: 'nilgiris',
      districtName: 'The Nilgiris',
      region: 'West' as const,
      assignedAdmin: null,
      status: 'unassigned' as const,
      pendingArticlesCount: 0,
      unresolvedReportsCount: 1,
    },
    {
      districtId: 'cuddalore',
      districtName: 'Cuddalore',
      region: 'North' as const,
      assignedAdmin: null,
      status: 'unassigned' as const,
      pendingArticlesCount: 1,
      unresolvedReportsCount: 2,
    },
  ];

  const summary = getDistrictAssignmentSummary(rows);
  assert.equal(summary.totalDistricts, 6);
  assert.equal(summary.assignedDistricts, 1);
  assert.equal(summary.unassignedDistricts, 5);
  assert.equal(summary.unassignedDistricts, summary.totalDistricts - summary.assignedDistricts);
  assert.deepEqual(summary.unassignedWithReports.map((r) => r.districtId), ['cuddalore', 'nilgiris']);
  assert.deepEqual(summary.unassignedWithPendingModeration.map((r) => r.districtId), ['erode']);
  assert.deepEqual(summary.otherUnassigned.map((r) => r.districtId), ['ariyalur', 'vellore']);
  assert.deepEqual(summary.unassignedIssueRows.map((r) => r.districtId), ['cuddalore', 'nilgiris', 'erode']);

  const sorted = sortDistrictCoverageByPriority(rows);
  assert.deepEqual(sorted.map((r) => r.districtId), [
    'cuddalore', // unassigned + 2 reports
    'nilgiris',  // unassigned + 1 report
    'erode',     // unassigned + 2 pending articles
    'ariyalur',  // other unassigned (A)
    'vellore',   // other unassigned (V)
    'chennai',   // assigned last
  ]);
});

