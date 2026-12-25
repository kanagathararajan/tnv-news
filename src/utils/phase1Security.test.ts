import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENERIC_LOGIN_ERROR,
  authenticateUserCredentials,
  canUserViewArticle,
  getAuthorizedBreakingNewsArticle,
  validateArticleEngagement,
} from './newsLogic';
import type { Article, BreakingNewsState, User } from '../types';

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

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: 'art-1',
  title: 'Test Article',
  summary: 'Summary text',
  content: ['Paragraph one.'],
  coverImage: '/cover.jpg',
  imageCaption: 'Caption',
  districtId: 'chennai',
  category: 'Community',
  authorId: 'u-author-1',
  authorName: 'Author One',
  authorDesignation: 'Volunteer Author',
  status: 'approved',
  submittedAt: '2026-05-01T10:00:00Z',
  publishedAt: '2026-05-02T10:00:00Z',
  readTimeMinutes: 3,
  likedByUserIds: [],
  likeEvents: [],
  likesBaseCount: 0,
  isFeatured: false,
  isTopStory: false,
  isFictionalDemo: true,
  ...overrides,
});

const reader = makeUser({ id: 'u-reader', role: 'reader' });
const authorOwn = makeUser({ id: 'u-author-1', role: 'volunteer_author', email: 'author1@tnvnews.demo' });
const authorOther = makeUser({ id: 'u-author-2', role: 'volunteer_author', email: 'author2@tnvnews.demo' });
const adminChennai = makeUser({
  id: 'u-admin-chn',
  role: 'district_admin',
  email: 'admin.chn@tnvnews.demo',
  assignedDistrictIds: ['chennai'],
});
const adminMadurai = makeUser({
  id: 'u-admin-mdu',
  role: 'district_admin',
  email: 'admin.mdu@tnvnews.demo',
  assignedDistrictIds: ['madurai'],
});
const superAdmin = makeUser({
  id: 'u-super',
  role: 'super_admin',
  email: 'super@tnvnews.demo',
});

// BUG-01: Article direct-URL visibility authorization
test('BUG-01: visitors and readers can view only approved articles', () => {
  for (const status of ['draft', 'pending', 'rejected'] as const) {
    const art = makeArticle({ status });
    assert.equal(canUserViewArticle(null, art), false, `visitor must not view ${status}`);
    assert.equal(canUserViewArticle(reader, art), false, `reader must not view ${status}`);
  }
  const approved = makeArticle({ status: 'approved' });
  assert.equal(canUserViewArticle(null, approved), true);
  assert.equal(canUserViewArticle(reader, approved), true);
  assert.equal(canUserViewArticle(null, undefined), false);
  assert.equal(canUserViewArticle(superAdmin, null), false);
});

test('BUG-01: authors can preview only their own unpublished articles', () => {
  for (const status of ['draft', 'pending', 'rejected'] as const) {
    const own = makeArticle({ authorId: authorOwn.id, status });
    const other = makeArticle({ authorId: authorOther.id, status });
    assert.equal(canUserViewArticle(authorOwn, own), true, `author must preview own ${status}`);
    assert.equal(canUserViewArticle(authorOwn, other), false, `author must not preview other ${status}`);
  }
  const demotedAuthor = makeUser({ id: authorOwn.id, role: 'reader' });
  assert.equal(
    canUserViewArticle(demotedAuthor, makeArticle({ authorId: authorOwn.id, status: 'draft' })),
    false,
    'demoted user must not preview private draft',
  );
});

test('BUG-01: district admins can preview assigned non-draft articles only; super admin can view all', () => {
  const chennaiDraft = makeArticle({ districtId: 'chennai', status: 'draft' });
  const chennaiPending = makeArticle({ districtId: 'chennai', status: 'pending' });
  const chennaiRejected = makeArticle({ districtId: 'chennai', status: 'rejected' });
  const maduraiPending = makeArticle({ districtId: 'madurai', status: 'pending' });

  // District Admin MUST NOT view private author drafts
  assert.equal(canUserViewArticle(adminChennai, chennaiDraft), false);
  // District Admin MAY view pending/rejected articles in assigned districts
  assert.equal(canUserViewArticle(adminChennai, chennaiPending), true);
  assert.equal(canUserViewArticle(adminChennai, chennaiRejected), true);
  // District Admin MUST NOT view unpublished articles outside assigned districts
  assert.equal(canUserViewArticle(adminChennai, maduraiPending), false);
  assert.equal(canUserViewArticle(adminMadurai, chennaiPending), false);

  // Super Admin may preview all statuses across all districts
  assert.equal(canUserViewArticle(superAdmin, chennaiDraft), true);
  assert.equal(canUserViewArticle(superAdmin, chennaiPending), true);
  assert.equal(canUserViewArticle(superAdmin, chennaiRejected), true);
  assert.equal(canUserViewArticle(superAdmin, maduraiPending), true);
});

// BUG-03: Engagement and reporting validation
test('BUG-03: engagement and reporting actions require auth, existing article, and approved status', () => {
  const approved = makeArticle({ status: 'approved' });
  assert.equal(validateArticleEngagement(reader, approved, 'like an article').valid, true);

  // Unauthenticated
  const unauth = validateArticleEngagement(null, approved, 'comment');
  assert.equal(unauth.valid, false);
  assert.equal(unauth.requiresAuth, true);

  // Missing article
  const missing = validateArticleEngagement(reader, undefined, 'save an article');
  assert.equal(missing.valid, false);
  assert.equal(missing.requiresAuth, undefined);

  // Draft, pending, rejected must all fail even for author / super admin
  for (const status of ['draft', 'pending', 'rejected'] as const) {
    const unpublished = makeArticle({ status, authorId: authorOwn.id });
    for (const actor of [reader, authorOwn, adminChennai, superAdmin]) {
      const res = validateArticleEngagement(actor, unpublished, 'report an article');
      assert.equal(res.valid, false, `${actor.role} must not engage with ${status}`);
      assert.match(res.error ?? '', /approved/i);
    }
  }
});

// BUG-04: Fail-closed login verification
test('BUG-04: authenticateUserCredentials fails closed with generic error and never leaks passwords or email existence', () => {
  const users: User[] = [
    makeUser({ id: 'u1', email: 'valid@tnvnews.demo', password: 'Password123' }),
    makeUser({ id: 'u2', email: 'missingpw@tnvnews.demo', password: undefined }),
    makeUser({ id: 'u3', email: 'emptypw@tnvnews.demo', password: '' }),
  ];

  // Valid login (including trimmed + uppercase email normalization)
  const ok = authenticateUserCredentials('  VALID@TNVNEWS.DEMO ', 'Password123', users);
  assert.equal(ok.success, true);
  assert.equal(ok.user?.id, 'u1');

  // Wrong password
  const wrongPw = authenticateUserCredentials('valid@tnvnews.demo', 'WrongPassword', users);
  assert.equal(wrongPw.success, false);
  assert.equal(wrongPw.error, GENERIC_LOGIN_ERROR);
  assert.doesNotMatch(wrongPw.error ?? '', /Password123/);

  // Unknown email returns identical generic error
  const unknown = authenticateUserCredentials('nobody@tnvnews.demo', 'Password123', users);
  assert.equal(unknown.success, false);
  assert.equal(unknown.error, GENERIC_LOGIN_ERROR);

  // Empty password rejected
  const emptyInput = authenticateUserCredentials('valid@tnvnews.demo', '', users);
  assert.equal(emptyInput.success, false);
  assert.equal(emptyInput.error, GENERIC_LOGIN_ERROR);

  // Account missing password property fails closed (even when password is empty or non-empty)
  const missingAccountPw1 = authenticateUserCredentials('missingpw@tnvnews.demo', '', users);
  const missingAccountPw2 = authenticateUserCredentials('missingpw@tnvnews.demo', 'anything', users);
  assert.equal(missingAccountPw1.success, false);
  assert.equal(missingAccountPw1.error, GENERIC_LOGIN_ERROR);
  assert.equal(missingAccountPw2.success, false);
  assert.equal(missingAccountPw2.error, GENERIC_LOGIN_ERROR);

  // Account with empty stored password fails closed
  const emptyAccountPw = authenticateUserCredentials('emptypw@tnvnews.demo', '', users);
  assert.equal(emptyAccountPw.success, false);
  assert.equal(emptyAccountPw.error, GENERIC_LOGIN_ERROR);
});

// BUG-06: Breaking News authorization
test('BUG-06: getAuthorizedBreakingNewsArticle only returns active approved article with no isLiveUpdate fallback', () => {
  const approvedLive = makeArticle({ id: 'art-ok', status: 'approved', isLiveUpdate: true });
  const pendingLive = makeArticle({ id: 'art-pend', status: 'pending', isLiveUpdate: true });
  const draftLive = makeArticle({ id: 'art-draft', status: 'draft', isLiveUpdate: true });
  const rejectedLive = makeArticle({ id: 'art-rej', status: 'rejected', isLiveUpdate: true });
  const articles = [approvedLive, pendingLive, draftLive, rejectedLive];

  const baseBreaking: BreakingNewsState = {
    isActive: true,
    headline: 'Breaking Bulletin',
    articleId: 'art-ok',
    updatedAt: '2026-05-02T12:00:00Z',
    updatedByName: 'Super Admin',
  };

  // Active + approved -> allowed
  assert.equal(getAuthorizedBreakingNewsArticle(baseBreaking, articles)?.id, 'art-ok');

  // Inactive + approved -> blocked
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, isActive: false }, articles),
    null,
  );

  // Active + pending/draft/rejected -> blocked (no fallback to approvedLive!)
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: 'art-pend' }, articles),
    null,
  );
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: 'art-draft' }, articles),
    null,
  );
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: 'art-rej' }, articles),
    null,
  );

  // Active + missing/null articleId -> blocked (no fallback to isLiveUpdate!)
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: 'missing-id' }, articles),
    null,
  );
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: null }, articles),
    null,
  );
  assert.equal(
    getAuthorizedBreakingNewsArticle({ ...baseBreaking, articleId: '   ' }, articles),
    null,
  );

  // Empty articles -> blocked
  assert.equal(getAuthorizedBreakingNewsArticle(baseBreaking, []), null);
});
