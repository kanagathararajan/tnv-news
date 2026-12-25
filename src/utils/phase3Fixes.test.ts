import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUserRoleChange,
  canUserEditArticle,
  canUserManageAssignments,
  canUserModerateArticle,
  canUserRemoveArticle,
  canUserViewArticle,
  enforceExclusiveDistrictAssignments,
  getAssignedAdminForDistrict,
  getAuthorizedBreakingNewsArticle,
  getDistrictCoverageSummary,
  getNotificationRoute,
  getTrendingArticles,
  getVisibleNotificationsForUser,
  inferNotificationType,
  isDuplicateNotification,
  transferDistrictAssignment,
  validateDistrictAssignment,
  validateDistrictTransfer,
} from './newsLogic';
import {
  canAdminActOnReport,
  canAdminViewReport,
  validateReportSubmission,
} from './reportLogic';
import type {
  AppNotification,
  Article,
  ArticleReport,
  District,
  User,
} from '../types';

const VALID_DISTRICTS: District[] = [
  { id: 'general-tn', name: 'General TN', slug: 'general-tn', region: 'Statewide', description: '', isGeneral: true },
  { id: 'chennai', name: 'Chennai', slug: 'chennai', region: 'North', description: '' },
  { id: 'salem', name: 'Salem', slug: 'salem', region: 'West', description: '' },
  { id: 'coimbatore', name: 'Coimbatore', slug: 'coimbatore', region: 'West', description: '' },
  { id: 'madurai', name: 'Madurai', slug: 'madurai', region: 'South', description: '' },
  { id: 'thanjavur', name: 'Thanjavur', slug: 'thanjavur', region: 'Delta', description: '' },
];

const OPERATIONAL_IDS = VALID_DISTRICTS.filter((d) => !d.isGeneral).map((d) => d.id);

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u-1',
  name: 'Test User',
  email: 'test@tnvnews.demo',
  password: 'Password123',
  role: 'reader',
  avatarInitials: 'TU',
  avatarColor: '#064B2F',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: 'art-201',
  title: 'Test Pending Article',
  summary: 'Summary',
  content: ['Paragraph'],
  coverImage: 'https://example.com/img.jpg',
  imageCaption: 'Caption',
  districtId: 'chennai',
  category: 'Community',
  authorId: 'u-author-1',
  authorName: 'Author One',
  authorDesignation: 'Reporter',
  publishedAt: '2026-12-20T00:00:00Z',
  submittedAt: '2026-12-20T00:00:00Z',
  readTimeMinutes: 3,
  status: 'pending',
  isFeatured: false,
  isTopStory: false,
  likedByUserIds: [],
  likeEvents: [],
  likesBaseCount: 0,
  isFictionalDemo: true,
  ...overrides,
});

const makeReport = (overrides: Partial<ArticleReport> = {}): ArticleReport => ({
  id: 'rpt-1',
  articleId: 'art-101',
  articleTitle: 'Published Story',
  districtId: 'chennai',
  reporterUserId: 'u-reader-1',
  reporterName: 'Reader One',
  reporterEmail: 'reader@tnvnews.demo',
  reporterIsAnonymous: false,
  reason: 'False or inaccurate information',
  explanation: 'Fact check requested.',
  submittedAt: '2026-12-21T00:00:00Z',
  status: 'new',
  ...overrides,
});

const makeBaseUsers = (): User[] => [
  makeUser({ id: 'u-reader-1', name: 'Reader One', role: 'reader', preferredDistrictIds: ['chennai'] }),
  makeUser({
    id: 'u-author-1',
    name: 'Author One',
    role: 'volunteer_author',
    preferredDistrictIds: ['madurai'],
    assignedDistrictIds: ['chennai', 'madurai'], // Author beat districts (non-admin)
  }),
  makeUser({
    id: 'u-admin-a',
    name: 'Admin A',
    role: 'district_admin',
    preferredDistrictIds: ['chennai'],
    assignedDistrictIds: ['chennai', 'salem'],
  }),
  makeUser({
    id: 'u-admin-b',
    name: 'Admin B',
    role: 'district_admin',
    preferredDistrictIds: ['coimbatore'],
    assignedDistrictIds: ['coimbatore'],
  }),
  makeUser({
    id: 'u-admin-c',
    name: 'Admin C',
    role: 'district_admin',
    preferredDistrictIds: ['madurai', 'thanjavur'],
    assignedDistrictIds: ['madurai', 'thanjavur'],
  }),
  makeUser({
    id: 'u-super-1',
    name: 'Super Admin',
    role: 'super_admin',
    preferredDistrictIds: ['chennai'],
    assignedDistrictIds: [],
  }),
];

test('Phase 3 (1): Admin A and Admin B manage multiple districts independently', () => {
  const users = makeBaseUsers();
  const adminA = getAssignedAdminForDistrict(users, 'chennai');
  const adminASalem = getAssignedAdminForDistrict(users, 'salem');
  const adminB = getAssignedAdminForDistrict(users, 'coimbatore');
  assert.equal(adminA?.id, 'u-admin-a');
  assert.equal(adminASalem?.id, 'u-admin-a');
  assert.equal(adminB?.id, 'u-admin-b');
  // Author beat districts must never count as admin ownership
  assert.equal(getAssignedAdminForDistrict(users, 'madurai')?.id, 'u-admin-c');
});

test('Phase 3 (2): Assigning a district already owned by another admin is rejected', () => {
  const users = makeBaseUsers();
  const result = validateDistrictAssignment(users, 'u-admin-b', ['coimbatore', 'chennai'], OPERATIONAL_IDS);
  assert.equal(result.valid, false);
  assert.equal(result.conflicts?.length, 1);
  assert.equal(result.conflicts?.[0].districtId, 'chennai');
  assert.equal(result.conflicts?.[0].currentAdminId, 'u-admin-a');
});

test('Phase 3 (3): Super Admin cannot be assigned or transferred as a District Admin', () => {
  const users = makeBaseUsers();
  const assignCheck = validateDistrictAssignment(users, 'u-super-1', ['chennai'], OPERATIONAL_IDS);
  assert.equal(assignCheck.valid, false);
  assert.match(assignCheck.error ?? '', /super admin/i);

  const transferCheck = validateDistrictTransfer(users, 'chennai', 'u-super-1', OPERATIONAL_IDS);
  assert.equal(transferCheck.valid, false);
  assert.match(transferCheck.error ?? '', /super admin/i);
});

test('Phase 3 (4): Account roles are fixed and cannot be changed via applyUserRoleChange', () => {
  const users = makeBaseUsers();
  const transitions: Array<[string, User['role']]> = [
    ['u-reader-1', 'volunteer_author'],
    ['u-reader-1', 'district_admin'],
    ['u-reader-1', 'super_admin'],
    ['u-author-1', 'reader'],
    ['u-author-1', 'district_admin'],
    ['u-author-1', 'super_admin'],
    ['u-admin-c', 'super_admin'],
    ['u-admin-c', 'volunteer_author'],
    ['u-super-1', 'district_admin'],
  ];

  for (const [userId, targetRole] of transitions) {
    const before = users.find((u) => u.id === userId)!;
    const after = applyUserRoleChange(users, userId, targetRole);
    const unchanged = after.find((u) => u.id === userId)!;
    assert.equal(unchanged.role, before.role);
    assert.deepEqual(unchanged.assignedDistrictIds, before.assignedDistrictIds);
  }
});

test('Phase 3 (5): Readers, Authors, and Super Admins cannot be assigned districts', () => {
  const users = makeBaseUsers();
  for (const nonAdminId of ['u-reader-1', 'u-author-1', 'u-super-1']) {
    const assignCheck = validateDistrictAssignment(users, nonAdminId, ['salem'], OPERATIONAL_IDS);
    assert.equal(assignCheck.valid, false);
    const transferCheck = validateDistrictTransfer(users, 'salem', nonAdminId, OPERATIONAL_IDS);
    assert.equal(transferCheck.valid, false);
  }
});

test('Phase 3 (6): Removing all districts from a District Admin preserves account and district_admin role', () => {
  const users = makeBaseUsers();
  const afterRemove = users.map((u) =>
    u.id === 'u-admin-c' ? { ...u, assignedDistrictIds: [] } : u,
  );
  const adminC = afterRemove.find((u) => u.id === 'u-admin-c')!;
  assert.equal(adminC.role, 'district_admin');
  assert.deepEqual(adminC.assignedDistrictIds, []);

  const coverage = getDistrictCoverageSummary(VALID_DISTRICTS, afterRemove, [], []);
  assert.equal(coverage.find((c) => c.districtId === 'madurai')!.status, 'unassigned');
  assert.equal(coverage.find((c) => c.districtId === 'thanjavur')!.status, 'unassigned');

  // Trying to promote an Author via transferDistrictAssignment is strictly blocked
  const blockedPromo = transferDistrictAssignment(afterRemove, 'madurai', 'u-author-1');
  assert.equal(blockedPromo.find((u) => u.id === 'u-author-1')!.role, 'volunteer_author');
  assert.equal(getAssignedAdminForDistrict(blockedPromo, 'madurai'), null);
});

test('Phase 3 (7): Removing then assigning a district moves pending article moderation access without altering article data', () => {
  const users = makeBaseUsers();
  const pendingArticle = makeArticle({ id: 'art-201', districtId: 'chennai', status: 'pending' });
  const beforeSnapshot = JSON.stringify(pendingArticle);

  // Direct transfer without removal is blocked
  const directCheck = validateDistrictTransfer(users, 'chennai', 'u-admin-b', OPERATIONAL_IDS);
  assert.equal(directCheck.valid, false);
  assert.match(directCheck.error ?? '', /remove the existing assignment/i);

  // Step 1: Remove from Admin A (Admin A retains Salem)
  const afterRemove = users.map((u) =>
    u.id === 'u-admin-a'
      ? { ...u, assignedDistrictIds: u.assignedDistrictIds.filter((id) => id !== 'chennai') }
      : u,
  );
  assert.deepEqual(afterRemove.find((u) => u.id === 'u-admin-a')!.assignedDistrictIds, ['salem']);

  // Step 2: Assign unassigned Chennai to Admin B (Admin B retains Coimbatore)
  const afterAssign = transferDistrictAssignment(afterRemove, 'chennai', 'u-admin-b');
  const adminAAfter = afterAssign.find((u) => u.id === 'u-admin-a')!;
  const adminBAfter = afterAssign.find((u) => u.id === 'u-admin-b')!;

  assert.deepEqual(adminAAfter.assignedDistrictIds, ['salem']);
  assert.deepEqual(adminBAfter.assignedDistrictIds, ['coimbatore', 'chennai']);
  assert.equal(canUserModerateArticle(adminAAfter, pendingArticle), false);
  assert.equal(canUserModerateArticle(adminBAfter, pendingArticle), true);
  assert.equal(JSON.stringify(pendingArticle), beforeSnapshot);
});

test('Phase 3 (8): Removing then assigning a district moves Reader Report access while preserving status and resolved history', () => {
  const users = makeBaseUsers();
  const unresolvedReport = makeReport({ id: 'rpt-open', districtId: 'chennai', status: 'under_review' });
  const resolvedReport = makeReport({
    id: 'rpt-done',
    districtId: 'chennai',
    status: 'resolved',
    resolutionNote: 'Verified with district desk.',
  });

  const afterRemove = users.map((u) =>
    u.id === 'u-admin-a'
      ? { ...u, assignedDistrictIds: u.assignedDistrictIds.filter((id) => id !== 'chennai') }
      : u,
  );
  const afterAssign = transferDistrictAssignment(afterRemove, 'chennai', 'u-admin-b');
  const adminAAfter = afterAssign.find((u) => u.id === 'u-admin-a')!;
  const adminBAfter = afterAssign.find((u) => u.id === 'u-admin-b')!;

  assert.equal(canAdminViewReport(adminAAfter, unresolvedReport), false);
  assert.equal(canAdminActOnReport(adminAAfter, unresolvedReport.districtId), false);
  assert.equal(canAdminViewReport(adminBAfter, unresolvedReport), true);
  assert.equal(canAdminActOnReport(adminBAfter, unresolvedReport.districtId), true);
  assert.equal(canAdminViewReport(adminBAfter, resolvedReport), true);
  assert.equal(resolvedReport.status, 'resolved');
  assert.equal(resolvedReport.resolutionNote, 'Verified with district desk.');
});

test('Phase 3 (9): Transfer-out and transfer-in notifications dedupe cleanly, never get suppressed, and route correctly', () => {
  const adminA = makeUser({ id: 'u-admin-a', role: 'district_admin' });
  const adminB = makeUser({ id: 'u-admin-b', role: 'district_admin' });
  const nowIso = '2026-12-24T12:00:00.000Z';

  const outNotif: AppNotification = {
    id: 'notif-sub-tout-1',
    userId: adminA.id,
    districtId: 'chennai',
    articleId: '',
    type: 'submission',
    eventKey: `transfer-out:chennai:${adminA.id}:${adminB.id}:${nowIso}`,
    headline: 'District Reassigned: Chennai',
    message: 'Transferred to Admin B.',
    createdAt: nowIso,
    readByUserIds: [],
  };
  const inNotif: AppNotification = {
    id: 'notif-sub-tin-1',
    userId: adminB.id,
    districtId: 'chennai',
    articleId: '',
    type: 'submission',
    eventKey: `transfer-in:chennai:${adminA.id}:${adminB.id}:${nowIso}`,
    headline: 'Reassigned Submission Queue: Chennai',
    message: 'Transferred from Admin A.',
    createdAt: nowIso,
    readByUserIds: [],
  };

  // Not suppressed even when instantAlerts is disabled
  const disabledSubs = [{ districtId: 'chennai', instantAlerts: false, dailyDigest: false }];
  assert.deepEqual(getVisibleNotificationsForUser(adminA, [outNotif, inNotif], disabledSubs).map((n) => n.id), ['notif-sub-tout-1']);
  assert.deepEqual(getVisibleNotificationsForUser(adminB, [outNotif, inNotif], disabledSubs).map((n) => n.id), ['notif-sub-tin-1']);

  // Dedupe blocks exact repeat eventKey, allows distinct subsequent transfer
  assert.equal(
    isDuplicateNotification([outNotif], {
      userId: adminA.id,
      articleId: '',
      districtId: 'chennai',
      type: 'submission',
      eventKey: outNotif.eventKey,
    }),
    true,
  );
  assert.equal(
    isDuplicateNotification([outNotif], {
      userId: adminA.id,
      articleId: '',
      districtId: 'chennai',
      type: 'submission',
      eventKey: `transfer-out:chennai:${adminA.id}:${adminB.id}:later`,
    }),
    false,
  );

  // Route compatibility
  assert.equal(getNotificationRoute(inNotif, adminB), '/admin?view=reviews&status=pending');
  assert.equal(getNotificationRoute(outNotif, adminA), '/admin?view=reviews&status=pending');
});

test('Phase 3 (10): Invalid operational districts and same-admin reassignment are rejected', () => {
  const users = makeBaseUsers();
  assert.equal(validateDistrictTransfer(users, 'general-tn', 'u-admin-b', OPERATIONAL_IDS).valid, false);
  assert.equal(validateDistrictTransfer(users, 'unknown-district', 'u-admin-b', OPERATIONAL_IDS).valid, false);
  assert.equal(validateDistrictTransfer(users, '', 'u-admin-b', OPERATIONAL_IDS).valid, false);

  const sameAdmin = validateDistrictTransfer(users, 'chennai', 'u-admin-a', OPERATIONAL_IDS);
  assert.equal(sameAdmin.valid, false);
  assert.match(sameAdmin.error ?? '', /already assigned/i);

  const missingUser = validateDistrictTransfer(users, 'chennai', 'u-does-not-exist', OPERATIONAL_IDS);
  assert.equal(missingUser.valid, false);
});

test('Phase 3 (11): Only Super Admin can manage or reassign districts', () => {
  const users = makeBaseUsers();
  for (const user of users) {
    assert.equal(canUserManageAssignments(user), user.role === 'super_admin');
  }
  assert.equal(canUserManageAssignments(null), false);
});

test('Phase 3 (12): Reader Reports prevent duplicate submissions and preserve Super Admin escalation access', () => {
  const users = makeBaseUsers();
  const reader = users.find((u) => u.id === 'u-reader-1')!;
  const superAdmin = users.find((u) => u.id === 'u-super-1')!;
  const adminA = users.find((u) => u.id === 'u-admin-a')!;
  const approvedArticle = makeArticle({ id: 'art-101', districtId: 'chennai', status: 'approved' });
  const existingReports = [makeReport({ articleId: approvedArticle.id, reporterUserId: reader.id, status: 'new' })];

  const dupResult = validateReportSubmission(
    existingReports,
    approvedArticle.id,
    reader.id,
    'False or inaccurate information',
    'Submitting a duplicate report',
  );
  assert.equal(dupResult.valid, false);
  assert.match(dupResult.error ?? '', /already|active|review/i);

  assert.equal(canAdminActOnReport(adminA, 'chennai'), true);
  assert.equal(canAdminActOnReport(adminA, 'madurai'), false);
  assert.equal(canAdminActOnReport(superAdmin, 'madurai'), true);

  // Enforce exclusivity removes legacy duplicates without deleting any user
  const overlapping = users.map((u) =>
    u.id === 'u-admin-b' ? { ...u, assignedDistrictIds: ['chennai', 'coimbatore'] } : u,
  );
  const reconciled = enforceExclusiveDistrictAssignments(overlapping);
  assert.equal(reconciled.length, overlapping.length);
  assert.deepEqual(reconciled.find((u) => u.id === 'u-admin-a')!.assignedDistrictIds, ['chennai', 'salem']);
  assert.deepEqual(reconciled.find((u) => u.id === 'u-admin-b')!.assignedDistrictIds, ['coimbatore']);
});

test('Phase 3 Follow-Up (13): Exact District Reassigned and New District Assigned titles, type inference, routing, and minute-bucket dedupe', () => {
  const adminA = makeUser({ id: 'u-admin-a', role: 'district_admin', assignedDistrictIds: ['salem'] });
  const adminB = makeUser({ id: 'u-admin-b', role: 'district_admin', assignedDistrictIds: ['coimbatore', 'chennai'] });
  const superAdmin = makeUser({ id: 'u-super-1', role: 'super_admin', assignedDistrictIds: [] });
  const nowIso = '2026-12-24T12:30:10.000Z';
  const bucket = nowIso.slice(0, 16);

  const outNotif: AppNotification = {
    id: 'notif-sub-tout-chennai',
    userId: adminA.id,
    districtId: 'chennai',
    articleId: '',
    eventKey: `transfer-out:chennai:${adminA.id}:${bucket}`,
    headline: 'District Reassigned',
    message: 'Chennai district has been reassigned. You are no longer responsible for managing this district.',
    createdAt: nowIso,
    readByUserIds: [],
  };
  const inNotif: AppNotification = {
    id: 'notif-sub-tin-chennai',
    userId: adminB.id,
    districtId: 'chennai',
    articleId: '',
    eventKey: `transfer-in:chennai:${adminB.id}:${bucket}`,
    headline: 'New District Assigned',
    message: 'Chennai district has been assigned to you. You are now responsible for managing its news and reports.',
    createdAt: nowIso,
    readByUserIds: [],
  };

  // Even without explicit type, legacy inference identifies both as 'submission'
  assert.equal(inferNotificationType(outNotif), 'submission');
  assert.equal(inferNotificationType(inNotif), 'submission');

  // Exact routes for District Admin and Super Admin
  assert.equal(getNotificationRoute(outNotif, adminA), '/admin');
  assert.equal(getNotificationRoute(inNotif, adminB), '/admin?view=reviews&status=pending');
  assert.equal(getNotificationRoute(outNotif, superAdmin), '/superadmin?tab=assignments');
  assert.equal(getNotificationRoute(inNotif, superAdmin), '/superadmin?tab=assignments');

  // Minute-bucket dedupe blocks repeated triggers within the same minute
  assert.equal(
    isDuplicateNotification([outNotif], {
      userId: adminA.id,
      articleId: '',
      districtId: 'chennai',
      type: 'submission',
      eventKey: `transfer-out:chennai:${adminA.id}:${bucket}`,
    }),
    true,
  );
  assert.equal(
    isDuplicateNotification([inNotif], {
      userId: adminB.id,
      articleId: '',
      districtId: 'chennai',
      type: 'submission',
      eventKey: `transfer-in:chennai:${adminB.id}:${bucket}`,
    }),
    true,
  );
});

test('Phase 3 Follow-Up (14): canUserRemoveArticle enforces role and assigned-district rules strictly', () => {
  const users = makeBaseUsers();
  const reader = users.find((u) => u.id === 'u-reader-1')!;
  const author = users.find((u) => u.id === 'u-author-1')!;
  const adminA = users.find((u) => u.id === 'u-admin-a')!; // chennai, salem
  const superAdmin = users.find((u) => u.id === 'u-super-1')!;

  const chennaiApproved = makeArticle({ id: 'art-c1', districtId: 'chennai', status: 'approved' });
  const maduraiApproved = makeArticle({ id: 'art-m1', districtId: 'madurai', status: 'approved' });
  const draftArt = makeArticle({ id: 'art-d1', districtId: 'chennai', status: 'draft' });
  const alreadyRemoved = makeArticle({ id: 'art-r1', districtId: 'chennai', status: 'removed' });

  assert.equal(canUserRemoveArticle(null, chennaiApproved), false);
  assert.equal(canUserRemoveArticle(reader, chennaiApproved), false);
  assert.equal(canUserRemoveArticle(author, chennaiApproved), false);

  // District Admin strictly assigned districts only
  assert.equal(canUserRemoveArticle(adminA, chennaiApproved), true);
  assert.equal(canUserRemoveArticle(adminA, maduraiApproved), false);
  assert.equal(canUserRemoveArticle(adminA, draftArt), false);
  assert.equal(canUserRemoveArticle(adminA, alreadyRemoved), false);

  // Super Admin any district non-draft non-removed
  assert.equal(canUserRemoveArticle(superAdmin, chennaiApproved), true);
  assert.equal(canUserRemoveArticle(superAdmin, maduraiApproved), true);
  assert.equal(canUserRemoveArticle(superAdmin, draftArt), false);
  assert.equal(canUserRemoveArticle(superAdmin, alreadyRemoved), false);
});

test('Phase 3 Follow-Up (15): Removed articles are blocked from public URLs, editing, moderation, trending, and breaking news', () => {
  const users = makeBaseUsers();
  const reader = users.find((u) => u.id === 'u-reader-1')!;
  const author = users.find((u) => u.id === 'u-author-1')!;
  const adminA = users.find((u) => u.id === 'u-admin-a')!;
  const superAdmin = users.find((u) => u.id === 'u-super-1')!;

  const now = new Date('2026-12-24T12:30:00Z');
  const recentLike = '2026-12-24T12:00:00Z';

  const removedArt = makeArticle({
    id: 'art-removed',
    authorId: author.id,
    districtId: 'chennai',
    status: 'removed',
    deletionReason: 'Verified inaccurate statistics.',
    removedAt: '2026-12-24T12:00:00Z',
    removedByUserId: adminA.id,
    removedByName: adminA.name,
    isFeatured: true,
    isTopStory: true,
    isLiveUpdate: true,
    likesBaseCount: 500,
    likeEvents: [
      { userId: 'u-1', likedAt: recentLike },
      { userId: 'u-2', likedAt: recentLike },
    ],
  });
  const approvedArt = makeArticle({
    id: 'art-live',
    districtId: 'chennai',
    status: 'approved',
    likesBaseCount: 5,
    likeEvents: [{ userId: 'u-1', likedAt: recentLike }],
  });

  // View guards
  assert.equal(canUserViewArticle(null, removedArt), false);
  assert.equal(canUserViewArticle(reader, removedArt), false);
  assert.equal(canUserViewArticle(author, removedArt), false);
  assert.equal(canUserViewArticle(adminA, removedArt), false);
  assert.equal(canUserViewArticle(superAdmin, removedArt), true);

  // Edit & moderation guards
  assert.equal(canUserEditArticle(author, removedArt), false);
  assert.equal(canUserModerateArticle(adminA, removedArt), false);
  assert.equal(canUserModerateArticle(superAdmin, removedArt), false);

  // Trending & Breaking News exclusion
  const trending = getTrendingArticles([removedArt, approvedArt], now);
  assert.deepEqual(trending.map((a) => a.id), ['art-live']);

  const breaking = getAuthorizedBreakingNewsArticle(
    {
      isActive: true,
      headline: removedArt.title,
      articleId: removedArt.id,
      updatedAt: '2026-12-24T12:00:00Z',
      updatedByName: 'Admin',
    },
    [removedArt, approvedArt],
  );
  assert.equal(breaking, null);
});

test('Phase 3 Follow-Up (16): Article Removed notification infers moderation type and routes author to My Submissions', () => {
  const author = makeUser({ id: 'u-author-1', role: 'volunteer_author' });
  const notif: AppNotification = {
    id: 'notif-mod-rem-art-101',
    userId: author.id,
    districtId: 'chennai',
    articleId: 'art-101',
    type: 'moderation',
    eventKey: 'removed:art-101:2026-12-24T12:30',
    headline: 'Article Removed',
    message: 'Your article "Chennai Metro Update" has been removed by the admin. Reason: Verified inaccurate statistics.',
    createdAt: '2026-12-24T12:30:00.000Z',
    readByUserIds: [],
  };

  assert.equal(inferNotificationType({ ...notif, type: undefined }), 'moderation');
  assert.equal(getNotificationRoute(notif, author), '/author/submissions?view=articles');

  // Never suppressed even when instantAlerts disabled
  const disabledSubs = [{ districtId: 'chennai', instantAlerts: false, dailyDigest: false }];
  assert.deepEqual(
    getVisibleNotificationsForUser(author, [notif], disabledSubs).map((n) => n.id),
    ['notif-mod-rem-art-101'],
  );
});

