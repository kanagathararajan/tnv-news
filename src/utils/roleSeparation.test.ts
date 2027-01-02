import assert from 'node:assert/strict';
import test from 'node:test';
import { Article, User } from '../types';
import { MOCK_ARTICLES } from '../mock/articles';
import { MOCK_USERS } from '../mock/users';
import {
  applyUserRoleChange,
  buildAuthenticatedArticleRecord,
  canUserApproveDistrict,
  canUserEditArticle,
  canUserModerateArticle,
  canUserSubmitArticle,
  canUserWriteArticles,
  migrateUserRecord,
  reconcileSeededDemoAuthorship,
  transferDistrictAssignment,
} from './newsLogic';

const reader: User = {
  id: 'u-reader',
  name: 'Reader User',
  email: 'reader@test.demo',
  role: 'reader',
  avatarInitials: 'RU',
  avatarColor: '#176B3A',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
};

const author: User = {
  id: 'u-author',
  name: 'Author User',
  email: 'author@test.demo',
  role: 'volunteer_author',
  avatarInitials: 'AU',
  avatarColor: '#1F5D4A',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
};

const otherAuthor: User = {
  id: 'u-author-2',
  name: 'Other Author',
  email: 'author2@test.demo',
  role: 'volunteer_author',
  avatarInitials: 'OA',
  avatarColor: '#1F5D4A',
  preferredDistrictIds: ['salem'],
  assignedDistrictIds: [],
  joinedAt: '2026-01-01T00:00:00Z',
};

const districtAdmin: User = {
  id: 'u-admin',
  name: 'District Admin User',
  email: 'admin@test.demo',
  role: 'district_admin',
  avatarInitials: 'DA',
  avatarColor: '#104D2B',
  preferredDistrictIds: ['chennai'],
  assignedDistrictIds: ['chennai', 'salem'],
  joinedAt: '2026-01-01T00:00:00Z',
};

const superAdmin: User = {
  id: 'u-super',
  name: 'Super Admin User',
  email: 'super@test.demo',
  role: 'super_admin',
  avatarInitials: 'SA',
  avatarColor: '#0B361E',
  preferredDistrictIds: [],
  assignedDistrictIds: [],
  hasAuthorPermission: true, // Manipulated state must NEVER grant Author rights
  joinedAt: '2026-01-01T00:00:00Z',
};

const basePayload = {
  title: 'Civic Water Audit Completed in Madurai',
  summary: 'Volunteers mapped 18 neighbourhood recharge pits.',
  content: 'Paragraph one.\n\nParagraph two.',
  coverImage: '',
  imageCaption: 'Civic audit',
  districtId: 'madurai',
  category: 'Environment' as const,
};

test('Role separation: Reader, District Admin, and Super Admin cannot create, submit, or write articles', () => {
  for (const nonAuthor of [null, reader, districtAdmin, superAdmin]) {
    assert.equal(canUserWriteArticles(nonAuthor), false);
    assert.equal(canUserSubmitArticle(nonAuthor), false);
    assert.equal(buildAuthenticatedArticleRecord(nonAuthor, basePayload), null);
  }

  assert.equal(canUserWriteArticles(author), true);
  assert.equal(canUserSubmitArticle(author), true);
  const created = buildAuthenticatedArticleRecord(author, basePayload, {
    nowIso: '2026-12-24T12:00:00.000Z',
    id: 'art-test-1',
  });
  assert.ok(created);
  assert.equal(created.authorId, author.id);
  assert.equal(created.authorName, author.name);
  assert.equal(created.authorDesignation, 'Author');
  assert.equal(created.status, 'pending');
  assert.equal(created.districtId, 'madurai'); // Author may submit for any district
});

test('Role separation: forged authorId, authorName, status, and editorial flags are ignored on creation', () => {
  const tamperedPayload = {
    ...basePayload,
    authorId: 'user-super-admin',
    authorName: 'Spoofed Name',
    authorDesignation: 'State Editorial Director',
    status: 'approved',
    isFeatured: true,
    isTopStory: true,
    likesBaseCount: 9999,
  } as typeof basePayload;

  const created = buildAuthenticatedArticleRecord(author, tamperedPayload, {
    nowIso: '2026-12-24T12:00:00.000Z',
    id: 'art-tampered',
  });
  assert.ok(created);
  assert.equal(created.authorId, author.id);
  assert.equal(created.authorName, author.name);
  assert.equal(created.authorDesignation, 'Author');
  assert.equal(created.status, 'pending');
  assert.equal(created.isFeatured, false);
  assert.equal(created.isTopStory, false);
  assert.equal(created.likesBaseCount, 0);
});

test('Role separation: only Authors can edit their own unpublished, non-removed articles', () => {
  assert.equal(canUserEditArticle(author, { authorId: author.id, status: 'draft' }), true);
  assert.equal(canUserEditArticle(author, { authorId: author.id, status: 'pending' }), true);
  assert.equal(canUserEditArticle(author, { authorId: author.id, status: 'rejected' }), true);
  assert.equal(canUserEditArticle(author, { authorId: author.id, status: 'approved' }), false);
  assert.equal(canUserEditArticle(author, { authorId: author.id, status: 'removed' }), false);
  assert.equal(canUserEditArticle(otherAuthor, { authorId: author.id, status: 'pending' }), false);
  assert.equal(canUserEditArticle(reader, { authorId: reader.id, status: 'pending' }), false);
  assert.equal(canUserEditArticle(districtAdmin, { authorId: districtAdmin.id, status: 'pending' }), false);
  assert.equal(canUserEditArticle(superAdmin, { authorId: superAdmin.id, status: 'pending' }), false);
});

test('Role separation: moderation strictly scopes District Admin to assigned districts and Super Admin platform-wide', () => {
  // Authors and Readers cannot approve/reject or moderate
  assert.equal(canUserApproveDistrict(reader, 'chennai'), false);
  assert.equal(canUserApproveDistrict(author, 'chennai'), false);
  assert.equal(
    canUserModerateArticle(author, { districtId: 'chennai', authorId: otherAuthor.id, status: 'pending' }),
    false,
  );
  assert.equal(
    canUserModerateArticle(author, { districtId: 'chennai', authorId: author.id, status: 'pending' }),
    false,
  );

  // District Admin strictly restricted to assigned districts
  assert.equal(
    canUserModerateArticle(districtAdmin, { districtId: 'chennai', authorId: author.id, status: 'pending' }),
    true,
  );
  assert.equal(
    canUserModerateArticle(districtAdmin, { districtId: 'salem', authorId: author.id, status: 'pending' }),
    true,
  );
  assert.equal(
    canUserModerateArticle(districtAdmin, { districtId: 'madurai', authorId: author.id, status: 'pending' }),
    false,
  );
  assert.equal(
    canUserModerateArticle(districtAdmin, { districtId: 'general', authorId: author.id, status: 'approved' }),
    false,
  );

  // Super Admin moderates platform-wide (including general), while self-moderation safeguard stays active
  assert.equal(
    canUserModerateArticle(superAdmin, { districtId: 'madurai', authorId: author.id, status: 'pending' }),
    true,
  );
  assert.equal(
    canUserModerateArticle(superAdmin, { districtId: 'general', authorId: author.id, status: 'approved' }),
    true,
  );
  assert.equal(
    canUserModerateArticle(superAdmin, { districtId: 'general', authorId: superAdmin.id, status: 'approved' }),
    false,
  );
});

test('Role separation: production handover mock collections are empty with zero seeded accounts or articles', () => {
  assert.equal(MOCK_USERS.length, 0);
  assert.equal(MOCK_ARTICLES.length, 0);
});

test('Role separation: legacy localStorage reconciliation fixes only art-107/art-109 fixtures and reports unrelated conflicts untouched', () => {
  const fixtureAuthor4: User = {
    ...author,
    id: 'user-author-4',
    name: 'Fixture Author Four',
    email: 'author4@test.demo',
  };
  const fixtureAuthor8: User = {
    ...author,
    id: 'user-author-8',
    name: 'Fixture Author Eight',
    email: 'author8@test.demo',
  };
  const fixtureSuper: User = {
    ...superAdmin,
    id: 'user-super-admin',
    name: 'Fixture Super',
    email: 'superfixture@test.demo',
  };
  const fixtureUsers = [fixtureAuthor4, fixtureAuthor8, fixtureSuper];

  const baseFixtureArticle: Article = {
    id: 'art-fixture-base',
    title: 'Fixture Article',
    summary: 'Fixture summary',
    content: ['Fixture paragraph.'],
    coverImage: '',
    imageCaption: 'Fixture caption',
    districtId: 'chennai',
    category: 'Environment',
    authorId: 'user-super-admin',
    authorName: 'Fixture Super',
    authorDesignation: 'State Editorial Director',
    publishedAt: '2026-12-01T09:00:00Z',
    submittedAt: '2026-12-01T08:00:00Z',
    readTimeMinutes: 2,
    status: 'approved',
    isFeatured: false,
    isTopStory: false,
    likedByUserIds: [],
    likeEvents: [],
    likesBaseCount: 0,
    isFictionalDemo: false,
  };

  const baseArt107: Article = {
    ...baseFixtureArticle,
    id: 'art-107',
    likesBaseCount: 222,
    likedByUserIds: ['user-reader-1'],
    isFeatured: true,
    isFictionalDemo: true,
  };
  const baseArt109: Article = {
    ...baseFixtureArticle,
    id: 'art-109',
    isFictionalDemo: true,
  };
  const customHistoricalConflict: Article = {
    ...baseFixtureArticle,
    id: 'art-custom-historical-999',
    title: 'Historical Editorial Note',
    isFictionalDemo: false,
  };

  const result = reconcileSeededDemoAuthorship(
    [baseArt107, baseArt109, customHistoricalConflict],
    fixtureUsers,
  );
  assert.equal(result.changed, true);
  assert.deepEqual(result.reconciledIds, ['art-107', 'art-109']);

  const fixed107 = result.articles.find((a) => a.id === 'art-107')!;
  assert.equal(fixed107.authorId, 'user-author-4');
  assert.equal(fixed107.authorName, 'Fixture Author Four');
  assert.equal(fixed107.likesBaseCount, 222);
  assert.deepEqual(fixed107.likedByUserIds, ['user-reader-1']);
  assert.equal(fixed107.isFeatured, true);
  assert.equal(fixed107.title, baseArt107.title);
  assert.equal(fixed107.publishedAt, baseArt107.publishedAt);

  const fixed109 = result.articles.find((a) => a.id === 'art-109')!;
  assert.equal(fixed109.authorId, 'user-author-8');
  assert.equal(fixed109.authorName, 'Fixture Author Eight');
  assert.equal(fixed109.title, baseArt109.title);

  // Unrelated historical record is NOT silently reassigned and IS reported as a conflict
  const untouchedCustom = result.articles.find((a) => a.id === 'art-custom-historical-999')!;
  assert.equal(untouchedCustom.authorId, 'user-super-admin');
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].articleId, 'art-custom-historical-999');
  assert.equal(result.conflicts[0].authorRole, 'super_admin');
});

test('Role separation: migration strips overlapping permissions and roles remain permanently fixed', () => {
  const migrated = migrateUserRecord({
    ...superAdmin,
    hasAuthorPermission: true,
  });
  assert.equal(migrated.hasAuthorPermission, false);
  assert.equal(migrated.role, 'super_admin');
  assert.equal(canUserWriteArticles(migrated), false);

  const unchangedRole = applyUserRoleChange(
    [{ ...author, hasAuthorPermission: false }],
    author.id,
    'super_admin',
  );
  assert.equal(unchangedRole[0].role, 'volunteer_author');

  const unchangedViaDistrict = transferDistrictAssignment(
    [{ ...author, hasAuthorPermission: false }],
    'chennai',
    author.id,
  );
  assert.equal(unchangedViaDistrict[0].role, 'volunteer_author');
  assert.deepEqual(unchangedViaDistrict[0].assignedDistrictIds, author.assignedDistrictIds);
});

test('Role separation: email uniqueness is enforced across all four roles', async () => {
  const { validateUniqueEmail } = await import('./newsLogic');
  const allUsers = [reader, author, districtAdmin, superAdmin];
  for (const u of allUsers) {
    const dup = validateUniqueEmail(`  ${u.email.toUpperCase()}  `, allUsers);
    assert.equal(dup.valid, false);
    assert.match(dup.error ?? '', /already exists/i);
  }
  const unique = validateUniqueEmail('new.official@tnvnews.demo', allUsers);
  assert.equal(unique.valid, true);
  assert.equal(unique.normalizedEmail, 'new.official@tnvnews.demo');
  assert.equal(new Set(MOCK_USERS.map((u) => u.email.toLowerCase())).size, MOCK_USERS.length);
});
