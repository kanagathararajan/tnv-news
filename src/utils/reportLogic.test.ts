import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REPORT_EXPLANATION_MAX_LEN,
  REPORT_RATE_LIMIT_MAX,
  canAdminActOnReport,
  canAdminViewReport,
  filterAndPaginateReports,
  formatRelativeTime,
  getDistrictContributors,
  getLatestReports,
  getReportMetrics,
  maskReporterEmail,
  sortReportsByDate,
  sortReportsByPriority,
  validateReportSubmission,
} from './reportLogic';
import { Article, ArticleReport, User } from '../types';

const chennaiAdmin: User = {
  id: 'admin-a',
  name: 'Priya Narayanan',
  email: 'admin.chennai@tnvnews.demo',
  role: 'district_admin',
  avatarInitials: 'PN',
  avatarColor: '#064B2F',
  preferredDistrictIds: ['chennai', 'coimbatore'],
  assignedDistrictIds: ['chennai', 'coimbatore'],
  joinedAt: '2026-01-01T00:00:00Z',
};

const superAdmin: User = {
  id: 'super-1',
  name: 'Aravindhan B',
  email: 'superadmin@tnvnews.demo',
  role: 'super_admin',
  avatarInitials: 'AB',
  avatarColor: '#003D26',
  preferredDistrictIds: [],
  assignedDistrictIds: [],
  hasAuthorPermission: false,
  joinedAt: '2026-01-01T00:00:00Z',
};

const reader: User = {
  id: 'reader-1',
  name: 'Ananya Sundaram',
  email: 'reader@tnvnews.demo',
  role: 'reader',
  avatarInitials: 'AS',
  avatarColor: '#064B2F',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
};

function makeReport(overrides: Partial<ArticleReport> = {}): ArticleReport {
  return {
    id: 'rpt-1',
    articleId: 'art-1',
    articleTitle: 'Sample Headline',
    districtId: 'chennai',
    reporterUserId: 'reader-1',
    reporterName: 'Ananya Sundaram',
    reporterEmail: 'reader@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Incorrect facts or statistics',
    explanation: 'Checked official records.',
    submittedAt: '2026-12-22T10:00:00Z',
    status: 'new',
    ...overrides,
  };
}

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: 'art-1',
    title: 'Sample',
    summary: 'Summary',
    content: ['Body paragraph'],
    coverImage: '',
    imageCaption: '',
    districtId: 'chennai',
    category: 'Education',
    authorId: 'u-1',
    authorName: 'Karthik M',
    authorDesignation: 'Volunteer Author',
    publishedAt: '2026-12-22T08:00:00Z',
    submittedAt: '2026-12-22T07:00:00Z',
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

test('canAdminViewReport and canAdminActOnReport grant equal access across all assigned districts', () => {
  const chennaiReport = makeReport({ districtId: 'chennai' });
  const cbeReport = makeReport({ districtId: 'coimbatore' });
  const maduraiReport = makeReport({ districtId: 'madurai' });

  // District Admin can view AND act equally on ALL assigned districts
  assert.equal(canAdminViewReport(chennaiAdmin, chennaiReport), true);
  assert.equal(canAdminActOnReport(chennaiAdmin, 'chennai'), true);
  assert.equal(canAdminViewReport(chennaiAdmin, cbeReport), true);
  assert.equal(canAdminActOnReport(chennaiAdmin, 'coimbatore'), true);

  // District Admin cannot view or act on unassigned district
  assert.equal(canAdminViewReport(chennaiAdmin, maduraiReport), false);
  assert.equal(canAdminActOnReport(chennaiAdmin, 'madurai'), false);

  // Super Admin can view and act everywhere; reader cannot
  assert.equal(canAdminViewReport(superAdmin, maduraiReport), true);
  assert.equal(canAdminActOnReport(superAdmin, 'madurai'), true);
  assert.equal(canAdminViewReport(reader, chennaiReport), false);
  assert.equal(canAdminActOnReport(reader, 'chennai'), false);
});

test('sortReportsByPriority puts new, under_review, escalated, then resolved', () => {
  const sorted = sortReportsByPriority([
    makeReport({ id: 'res', status: 'resolved', submittedAt: '2026-12-22T12:00:00Z' }),
    makeReport({ id: 'esc', status: 'escalated', submittedAt: '2026-12-22T12:00:00Z' }),
    makeReport({ id: 'ur', status: 'under_review', submittedAt: '2026-12-22T12:00:00Z' }),
    makeReport({ id: 'new-old', status: 'new', submittedAt: '2026-12-22T09:00:00Z' }),
    makeReport({ id: 'new-latest', status: 'new', submittedAt: '2026-12-22T13:00:00Z' }),
  ]);

  assert.deepEqual(
    sorted.map((r) => r.id),
    ['new-latest', 'new-old', 'ur', 'esc', 'res'],
  );
});

test('getReportMetrics computes accurate dynamic counts', () => {
  const m = getReportMetrics([
    makeReport({ status: 'new' }),
    makeReport({ status: 'new' }),
    makeReport({ status: 'under_review' }),
    makeReport({ status: 'escalated' }),
    makeReport({ status: 'resolved' }),
  ]);
  assert.deepEqual(m, {
    total: 5,
    newCount: 2,
    underReviewCount: 1,
    resolvedCount: 1,
    escalatedCount: 1,
  });
});

test('validateReportSubmission blocks duplicates, missing reasons, short Other explanations, and rate-limit bursts', () => {
  const now = new Date('2026-12-22T12:00:00Z');

  // Missing reason
  assert.equal(
    validateReportSubmission([], 'art-1', 'reader-1', '', 'details', now).valid,
    false,
  );

  // Too long explanation
  assert.equal(
    validateReportSubmission(
      [],
      'art-1',
      'reader-1',
      'Duplicate news',
      'x'.repeat(REPORT_EXPLANATION_MAX_LEN + 1),
      now,
    ).valid,
    false,
  );

  // "Other" requires at least 10 characters
  assert.equal(
    validateReportSubmission([], 'art-1', 'reader-1', 'Other', 'short', now).valid,
    false,
  );

  // Duplicate active report blocked; resolved report allows re-reporting
  const activeExisting = [
    makeReport({ articleId: 'art-1', reporterUserId: 'reader-1', status: 'under_review' }),
  ];
  assert.equal(
    validateReportSubmission(activeExisting, 'art-1', 'reader-1', 'Duplicate news', '', now).valid,
    false,
  );
  const resolvedExisting = [
    makeReport({ articleId: 'art-1', reporterUserId: 'reader-1', status: 'resolved' }),
  ];
  assert.equal(
    validateReportSubmission(resolvedExisting, 'art-1', 'reader-1', 'Duplicate news', '', now).valid,
    true,
  );

  // Hourly rate limit
  const burst: ArticleReport[] = Array.from({ length: REPORT_RATE_LIMIT_MAX }, (_, idx) =>
    makeReport({
      id: `burst-${idx}`,
      articleId: `art-other-${idx}`,
      reporterUserId: 'reader-1',
      submittedAt: '2026-12-22T11:30:00Z',
    }),
  );
  assert.equal(
    validateReportSubmission(burst, 'art-new', 'reader-1', 'Duplicate news', '', now).valid,
    false,
  );
});

test('maskReporterEmail respects anonymity and obscures personal email addresses', () => {
  assert.equal(maskReporterEmail('ananya@tnvnews.demo', true), 'Hidden for privacy');
  assert.equal(maskReporterEmail('ananya@tnvnews.demo', false), 'an****@tnvnews.demo');
});

test('getDistrictContributors displays Authors only from actual submissions, deduplicates districts covered, and filters by district', () => {
  const authorKarthik: User = {
    id: 'au-1',
    name: 'Karthik M',
    email: 'karthik@tnvnews.demo',
    role: 'volunteer_author',
    avatarInitials: 'KM',
    avatarColor: '#064B2F',
    preferredDistrictIds: ['chennai', 'coimbatore', 'salem'],
    assignedDistrictIds: ['chennai', 'coimbatore', 'salem'],
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const authorDivya: User = {
    id: 'au-2',
    name: 'Divya K',
    email: 'divya@tnvnews.demo',
    role: 'volunteer_author',
    avatarInitials: 'DK',
    avatarColor: '#064B2F',
    preferredDistrictIds: [],
    assignedDistrictIds: [], // No fixed district assignment
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const authorZeroSubmissions: User = {
    id: 'au-zero',
    name: 'Zero Submissions Author',
    email: 'zero@tnvnews.demo',
    role: 'volunteer_author',
    avatarInitials: 'ZS',
    avatarColor: '#064B2F',
    preferredDistrictIds: ['chennai'],
    assignedDistrictIds: ['chennai'], // Must NOT appear with 0 articles submitted
    joinedAt: '2026-01-01T00:00:00Z',
  };
  const authorOutOfScope: User = {
    id: 'au-3',
    name: 'OutOfScope Author',
    email: 'madurai@tnvnews.demo',
    role: 'volunteer_author',
    avatarInitials: 'OA',
    avatarColor: '#064B2F',
    preferredDistrictIds: ['madurai'],
    assignedDistrictIds: ['madurai'],
    joinedAt: '2026-01-01T00:00:00Z',
  };

  const allUsers: User[] = [
    chennaiAdmin,
    superAdmin,
    reader,
    authorKarthik,
    authorDivya,
    authorZeroSubmissions,
    authorOutOfScope,
  ];

  const articles: Article[] = [
    makeArticle({ id: 'a1', districtId: 'chennai', authorId: 'au-1', authorName: 'Karthik M', status: 'approved', submittedAt: '2026-12-20T07:00:00Z' }),
    makeArticle({ id: 'a2', districtId: 'chennai', authorId: 'au-1', authorName: 'Karthik M', status: 'pending', submittedAt: '2026-12-22T07:00:00Z' }),
    makeArticle({ id: 'a-draft', districtId: 'chennai', authorId: 'au-1', authorName: 'Karthik M', status: 'draft', submittedAt: '2026-12-24T07:00:00Z' }), // Excluded: private draft
    makeArticle({ id: 'a-removed', districtId: 'chennai', authorId: 'au-1', authorName: 'Karthik M', status: 'removed', submittedAt: '2026-12-23T07:00:00Z' }), // Excluded: removed
    makeArticle({ id: 'a3', districtId: 'coimbatore', authorId: 'au-1', authorName: 'Karthik M', status: 'rejected', submittedAt: '2026-12-21T07:00:00Z' }),
    makeArticle({ id: 'a4', districtId: 'coimbatore', authorId: 'au-2', authorName: 'Divya K', status: 'approved' }),
    makeArticle({ id: 'a5', districtId: 'chennai', authorId: 'admin-a', authorName: 'Priya Narayanan', status: 'approved' }), // Excluded: District Admin
    makeArticle({ id: 'a6', districtId: 'chennai', authorId: 'super-1', authorName: 'Aravindhan B', status: 'approved' }), // Excluded: Super Admin w/o Author grant
    makeArticle({ id: 'a7', districtId: 'chennai', authorId: 'reader-1', authorName: 'Ananya Sundaram', status: 'approved' }), // Excluded: Reader
    makeArticle({ id: 'a8', districtId: 'madurai', authorId: 'au-3', authorName: 'OutOfScope Author', status: 'approved' }), // Excluded: out of scope
  ];

  const chennaiOnly = getDistrictContributors(articles, allUsers, ['chennai']);
  assert.equal(chennaiOnly.length, 1);
  assert.equal(chennaiOnly[0].name, 'Karthik M');
  assert.equal(chennaiOnly[0].email, 'karthik@tnvnews.demo');
  assert.deepEqual(chennaiOnly[0].districtIds, ['chennai']); // Deduplicated & only submitted in Chennai
  assert.equal(chennaiOnly[0].totalSubmissions, 2);
  assert.equal(chennaiOnly[0].approvedCount, 1);
  assert.equal(chennaiOnly[0].pendingCount, 1);
  assert.equal(chennaiOnly[0].rejectedCount, 0);
  assert.equal(chennaiOnly[0].latestSubmittedAt, '2026-12-22T07:00:00Z');
  assert.equal(chennaiOnly.some((c) => c.userId === 'au-zero'), false);

  // Combined view deduplicates Karthik across Chennai + Coimbatore, includes unassigned Divya, excludes Salem (never submitted)
  const bothAssigned = getDistrictContributors(articles, allUsers, ['chennai', 'coimbatore']);
  assert.equal(bothAssigned.length, 2);
  const karthikCombined = bothAssigned.find((c) => c.userId === 'au-1');
  assert.deepEqual(karthikCombined?.districtIds, ['chennai', 'coimbatore']);
  assert.equal(karthikCombined?.totalSubmissions, 3);
  assert.equal(karthikCombined?.rejectedCount, 1);
  const divyaCombined = bothAssigned.find((c) => c.userId === 'au-2');
  assert.deepEqual(divyaCombined?.districtIds, ['coimbatore']);
  assert.equal(divyaCombined?.totalSubmissions, 1);
  assert.equal(bothAssigned.some((c) => c.name === 'Zero Submissions Author'), false);
  assert.equal(bothAssigned.some((c) => c.name === 'OutOfScope Author'), false);
  assert.equal(bothAssigned.some((c) => c.name === 'Priya Narayanan'), false);
  assert.equal(bothAssigned.some((c) => c.name === 'Aravindhan B'), false);
  assert.equal(bothAssigned.some((c) => c.name === 'Ananya Sundaram'), false);
});

test('getLatestReports returns strictly the N newest reports sorted newest first', () => {
  const sample = [
    makeReport({ id: 'r-old', submittedAt: '2026-12-20T08:00:00Z', status: 'new' }),
    makeReport({ id: 'r-1', submittedAt: '2026-12-23T12:00:00Z', status: 'resolved' }),
    makeReport({ id: 'r-2', submittedAt: '2026-12-23T11:00:00Z', status: 'under_review' }),
    makeReport({ id: 'r-3', submittedAt: '2026-12-23T10:00:00Z', status: 'new' }),
    makeReport({ id: 'r-4', submittedAt: '2026-12-23T09:00:00Z', status: 'escalated' }),
  ];
  assert.deepEqual(
    getLatestReports(sample, 3).map((r) => r.id),
    ['r-1', 'r-2', 'r-3'],
  );
  assert.deepEqual(
    sortReportsByDate(sample, 'oldest').map((r) => r.id),
    ['r-old', 'r-4', 'r-3', 'r-2', 'r-1'],
  );
});

test('formatRelativeTime produces concise human-readable labels', () => {
  const now = new Date('2026-12-23T12:00:00Z');
  assert.equal(formatRelativeTime('2026-12-23T11:59:30Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-12-23T11:45:00Z', now), '15 mins ago');
  assert.equal(formatRelativeTime('2026-12-23T10:00:00Z', now), '2 hours ago');
  assert.equal(formatRelativeTime('2026-12-22T10:00:00Z', now), 'Yesterday');
  assert.equal(formatRelativeTime('2026-12-20T12:00:00Z', now), '3 days ago');
});

test('filterAndPaginateReports filters by headline, district, reason, status, sorts, and paginates', () => {
  const dataset = [
    makeReport({ id: 'p1', articleTitle: 'Marina Cleanup', districtId: 'chennai', reason: 'Incorrect facts or statistics', status: 'new', submittedAt: '2026-12-23T12:00:00Z' }),
    makeReport({ id: 'p2', articleTitle: 'Wetlands Saplings', districtId: 'coimbatore', reason: 'Duplicate news', status: 'new', submittedAt: '2026-12-23T10:00:00Z' }),
    makeReport({ id: 'p3', articleTitle: 'Reading Rooms', districtId: 'madurai', reason: 'Copyright concerns', status: 'resolved', submittedAt: '2026-12-22T10:00:00Z' }),
    makeReport({ id: 'p4', articleTitle: 'Marina Update', districtId: 'chennai', reason: 'Copyright concerns', status: 'under_review', submittedAt: '2026-12-21T10:00:00Z' }),
  ];

  const byQuery = filterAndPaginateReports(dataset, { query: 'marina', sortDirection: 'oldest' });
  assert.deepEqual(byQuery.items.map((r) => r.id), ['p4', 'p1']);

  const byDistrictAndStatus = filterAndPaginateReports(dataset, { districtId: 'chennai', status: 'new' });
  assert.deepEqual(byDistrictAndStatus.items.map((r) => r.id), ['p1']);

  const byReason = filterAndPaginateReports(dataset, { reason: 'Copyright concerns' });
  assert.deepEqual(byReason.items.map((r) => r.id), ['p3', 'p4']);

  const page2 = filterAndPaginateReports(dataset, { page: 2, pageSize: 2, sortDirection: 'latest' });
  assert.equal(page2.totalItems, 4);
  assert.equal(page2.totalPages, 2);
  assert.equal(page2.currentPage, 2);
  assert.deepEqual(page2.items.map((r) => r.id), ['p3', 'p4']);
});

