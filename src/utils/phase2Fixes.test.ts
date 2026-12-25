import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COVER_IMAGE_BYTES,
  getNotificationRoute,
  getVisibleNotificationsForUser,
  inferNotificationType,
  isDuplicateNotification,
  validateCoverImageFile,
} from './newsLogic';
import type { AppNotification, SubscriptionPreference, User } from '../types';

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u-reader',
  name: 'Test Reader',
  email: 'reader@tnvnews.demo',
  password: 'Password123',
  role: 'reader',
  avatarInitials: 'TR',
  avatarColor: '#064B2F',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeNotif = (overrides: Partial<AppNotification> = {}): AppNotification => ({
  id: 'notif-1',
  userId: '*',
  districtId: 'chennai',
  articleId: 'art-101',
  headline: 'Test Headline',
  message: 'Test message',
  createdAt: '2026-12-21T04:00:00Z',
  readByUserIds: [],
  ...overrides,
});

// BUG-09: Subscription preference filtering
test('BUG-09: visibleNotifications respects instantAlerts for published alerts without suppressing targeted alerts', () => {
  const author = makeUser({ id: 'u-author-1', role: 'volunteer_author' });
  const subs: SubscriptionPreference[] = [
    { districtId: 'chennai', instantAlerts: false, dailyDigest: true },
    { districtId: 'madurai', instantAlerts: true, dailyDigest: false },
  ];

  const notifications: AppNotification[] = [
    makeNotif({ id: 'n-pub-chn', userId: '*', districtId: 'chennai', type: 'published' }),
    makeNotif({ id: 'n-pub-chn-direct', userId: 'u-author-1', districtId: 'chennai', type: 'published' }),
    makeNotif({ id: 'n-pub-mdu', userId: '*', districtId: 'madurai', type: 'published' }),
    makeNotif({ id: 'n-mod-chn', userId: 'u-author-1', districtId: 'chennai', type: 'moderation', headline: 'Article Approved: X' }),
    makeNotif({ id: 'n-sub-chn', userId: 'u-author-1', districtId: 'chennai', type: 'submission', headline: 'New Submission: X' }),
    makeNotif({ id: 'n-rpt-chn', userId: 'u-author-1', districtId: 'chennai', type: 'report', headline: 'Reader Report: X' }),
    makeNotif({ id: 'n-esc-chn', userId: 'u-author-1', districtId: 'chennai', type: 'escalation', headline: 'Escalated Report: X' }),
    makeNotif({ id: 'n-other-mod', userId: 'u-other', districtId: 'chennai', type: 'moderation', headline: 'Article Rejected: Y' }),
  ];

  const visibleIds = getVisibleNotificationsForUser(author, notifications, subs).map((n) => n.id);
  assert.deepEqual(visibleIds, [
    'n-pub-mdu',
    'n-mod-chn',
    'n-sub-chn',
    'n-rpt-chn',
    'n-esc-chn',
  ]);
  assert.deepEqual(getVisibleNotificationsForUser(null, notifications, subs), []);
});

// BUG-10: Legacy inference + type-aware deduplication
test('BUG-10: inferNotificationType handles explicit types and legacy localStorage records', () => {
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-1', headline: 'Regular story' })), 'published');
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-sub-123', headline: 'New Submission: Story' })), 'submission');
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-unassigned-123', headline: 'Pending Assignment: Story' })), 'submission');
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-mod-app-1', headline: 'Article Approved: Story' })), 'moderation');
  assert.equal(inferNotificationType(makeNotif({ id: 'legacy-1', headline: 'Article Rejected: Story' })), 'moderation');
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-rpt-1', headline: 'Reader Report: Story' })), 'report');
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-esc-1', headline: 'Escalated Report: Story' })), 'escalation');
  // Explicit type always wins
  assert.equal(inferNotificationType(makeNotif({ id: 'notif-sub-1', headline: 'New Submission: X', type: 'published' })), 'published');
});

test('BUG-10 & BUG-05: submission notifications never block publication or moderation notifications; duplicates of same event are blocked', () => {
  const existing: AppNotification[] = [
    makeNotif({
      id: 'notif-sub-1',
      userId: 'u-admin-1',
      districtId: 'chennai',
      articleId: 'art-500',
      headline: 'New Submission: Water Tank Drive',
      // Simulate legacy record without explicit type
    }),
    makeNotif({
      id: 'notif-mod-app-1',
      userId: 'u-author-1',
      districtId: 'chennai',
      articleId: 'art-500',
      type: 'moderation',
      eventKey: 'approved:art-500:t1',
      headline: 'Article Approved: Water Tank Drive',
    }),
  ];

  // Publication alert for same article is NOT blocked by legacy submission alert
  assert.equal(
    isDuplicateNotification(existing, {
      userId: 'u-admin-1',
      articleId: 'art-500',
      districtId: 'chennai',
      type: 'published',
      eventKey: 'published:art-500:t1',
    }),
    false,
  );

  // Duplicate approval notification for same submission timestamp IS blocked
  assert.equal(
    isDuplicateNotification(existing, {
      userId: 'u-author-1',
      articleId: 'art-500',
      districtId: 'chennai',
      type: 'moderation',
      eventKey: 'approved:art-500:t1',
    }),
    true,
  );

  // Subsequent moderation event after resubmission (new timestamp / eventKey) IS allowed
  assert.equal(
    isDuplicateNotification(existing, {
      userId: 'u-author-1',
      articleId: 'art-500',
      districtId: 'chennai',
      type: 'moderation',
      eventKey: 'approved:art-500:t2',
    }),
    false,
  );

  // Rejection notification is distinct from earlier submission notification
  assert.equal(
    isDuplicateNotification(existing, {
      userId: 'u-author-1',
      articleId: 'art-500',
      districtId: 'chennai',
      type: 'moderation',
      eventKey: 'rejected:art-500:t2:Needs source',
    }),
    false,
  );
});

// BUG-11: Role- and type-aware notification navigation
test('BUG-11: getNotificationRoute maps each notification type to the verified existing destination route', () => {
  const author = makeUser({ id: 'u-author', role: 'volunteer_author' });
  const districtAdmin = makeUser({ id: 'u-admin', role: 'district_admin', assignedDistrictIds: ['chennai'] });
  const superAdmin = makeUser({ id: 'u-super', role: 'super_admin' });

  assert.equal(
    getNotificationRoute(makeNotif({ type: 'published', articleId: 'art-101' }), author),
    '/article/art-101',
  );
  assert.equal(
    getNotificationRoute(makeNotif({ type: 'submission', articleId: 'art-201' }), districtAdmin),
    '/admin?view=reviews&status=pending',
  );
  assert.equal(
    getNotificationRoute(makeNotif({ type: 'submission', articleId: 'art-201' }), superAdmin),
    '/superadmin?tab=articles&status=pending',
  );
  assert.equal(
    getNotificationRoute(makeNotif({ type: 'moderation', articleId: 'art-201' }), author),
    '/author/submissions?view=articles',
  );
  assert.equal(
    getNotificationRoute(makeNotif({ type: 'report', articleId: 'art-101' }), districtAdmin),
    '/admin?view=reports',
  );
  assert.equal(
    getNotificationRoute(makeNotif({ type: 'escalation', articleId: 'art-101' }), superAdmin),
    '/superadmin?tab=reports',
  );
  // Legacy records without explicit type also route accurately
  assert.equal(
    getNotificationRoute(makeNotif({ id: 'notif-sub-99-u-admin', headline: 'New Submission: Demo', articleId: 'art-202' }), districtAdmin),
    '/admin?view=reviews&status=pending',
  );
});

// BUG-14: Image upload size & MIME type validation
test('BUG-14: validateCoverImageFile enforces supported formats, non-empty files, and 2 MB cap', () => {
  assert.equal(validateCoverImageFile({ type: 'image/png', size: 1024 }).valid, true);
  assert.equal(validateCoverImageFile({ type: 'image/jpeg', size: MAX_COVER_IMAGE_BYTES }).valid, true);
  assert.equal(validateCoverImageFile({ type: 'image/webp', size: 500_000 }).valid, true);

  assert.equal(validateCoverImageFile({ type: 'image/svg+xml', size: 500 }).valid, false);
  assert.equal(validateCoverImageFile({ type: 'application/pdf', size: 500 }).valid, false);
  assert.equal(validateCoverImageFile({ type: 'image/png', size: 0 }).valid, false);

  const oversized = validateCoverImageFile({ type: 'image/jpeg', size: MAX_COVER_IMAGE_BYTES + 1 });
  assert.equal(oversized.valid, false);
  assert.match(oversized.error ?? '', /2 MB/i);
});
