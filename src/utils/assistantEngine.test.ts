import test from 'node:test';
import assert from 'node:assert/strict';
import { Article, BreakingNewsState } from '../types';
import {
  answerArticleQuestion,
  detectCategoryInQuery,
  detectDistrictInQuery,
  extractArticleKeyPoints,
  extractArticleOverview,
  generateAssistantResponse,
  isReaderFacingPath,
} from './assistantEngine';

const NOW = new Date('2026-12-25T10:00:00.000Z');
const TWO_HOURS_AGO = new Date(NOW.getTime() - 2 * 60 * 60 * 1000).toISOString();
const THIRTY_HOURS_AGO = new Date(NOW.getTime() - 30 * 60 * 60 * 1000).toISOString();
const FIVE_DAYS_AGO = new Date(NOW.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString();

function makeArticle(overrides: Partial<Article>): Article {
  return {
    id: overrides.id ?? 'a-1',
    title: overrides.title ?? 'Sample Article',
    summary: overrides.summary ?? 'Sample summary sentence for testing.',
    content: overrides.content ?? [
      'First sentence introduces the local community initiative in detail.',
      'Second sentence reports that 250 volunteers participated across four wards.',
    ],
    coverImage: '/img.jpg',
    imageCaption: 'Caption',
    districtId: overrides.districtId ?? 'chennai',
    category: overrides.category ?? 'Education',
    authorId: 'user-author-1',
    authorName: 'Karthik',
    authorDesignation: 'District Volunteer Author',
    publishedAt: overrides.publishedAt ?? TWO_HOURS_AGO,
    submittedAt: overrides.submittedAt ?? TWO_HOURS_AGO,
    readTimeMinutes: 3,
    status: overrides.status ?? 'approved',
    isFeatured: false,
    isTopStory: false,
    likedByUserIds: [],
    likeEvents: overrides.likeEvents ?? [],
    likesBaseCount: overrides.likesBaseCount ?? 0,
    isFictionalDemo: true,
    ...overrides,
  };
}

const INACTIVE_BREAKING: BreakingNewsState = {
  isActive: false,
  headline: '',
  articleId: null,
  updatedAt: NOW.toISOString(),
  updatedByName: 'Super Admin',
};

const FIXTURE_ARTICLES: Article[] = [
  makeArticle({
    id: 'ch-edu-1',
    title: 'Chennai Evening Coding Class Opens for 120 Students',
    summary: 'Volunteers launch free weekend coding mentorship in Adyar.',
    content: [
      'Local college volunteers inaugurated a weekend coding hub in Adyar serving 120 government school students.',
      'Each session covers basic HTML, problem solving, and safe digital literacy skills.',
      'District mentors plan to expand the cohort to three additional libraries by March.',
    ],
    districtId: 'chennai',
    category: 'Education',
    publishedAt: TWO_HOURS_AGO,
    likeEvents: [
      { userId: 'u1', likedAt: TWO_HOURS_AGO },
      { userId: 'u2', likedAt: TWO_HOURS_AGO },
    ],
  }),
  makeArticle({
    id: 'ch-env-2',
    title: 'Marina Shoreline Cleanup Removes Three Tonnes of Waste',
    summary: 'Over 1,800 volunteers cleaned a three-kilometre stretch at dawn.',
    districtId: 'chennai',
    category: 'Environment',
    publishedAt: THIRTY_HOURS_AGO,
    likesBaseCount: 900, // Old lifetime likes must NOT trigger 24h trending
    likeEvents: [{ userId: 'u3', likedAt: THIRTY_HOURS_AGO }],
  }),
  makeArticle({
    id: 'ch-health-3',
    title: 'Free Blood Donation Camp Held in T Nagar',
    summary: 'Community doctors collected 185 units for public hospitals.',
    districtId: 'chennai',
    category: 'Healthcare',
    publishedAt: FIVE_DAYS_AGO,
    likeEvents: [{ userId: 'u4', likedAt: TWO_HOURS_AGO }],
  }),
  makeArticle({
    id: 'mdu-edu-4',
    title: 'Madurai Mobile Library Reaches 18 Rural Schools',
    summary: 'Evening reading vans distribute Tamil and English storybooks.',
    districtId: 'madurai',
    category: 'Education',
    publishedAt: TWO_HOURS_AGO,
    likeEvents: [
      { userId: 'u1', likedAt: TWO_HOURS_AGO },
      { userId: 'u2', likedAt: TWO_HOURS_AGO },
      { userId: 'u3', likedAt: TWO_HOURS_AGO },
    ],
  }),
  makeArticle({
    id: 'cb-edu-5',
    title: 'Coimbatore Science Fair Showcases Student Solar Lamps',
    summary: 'High school teams demo low-cost solar lighting kits.',
    districtId: 'coimbatore',
    category: 'Education',
    publishedAt: TWO_HOURS_AGO,
  }),
  makeArticle({
    id: 'sal-edu-6',
    title: 'Salem Career Guidance Workshop Draws 400 Youth',
    summary: 'Scholarship advisors explain state higher-education portals.',
    districtId: 'salem',
    category: 'Education',
    publishedAt: FIVE_DAYS_AGO,
  }),
  // Non-approved articles MUST never appear in assistant output
  makeArticle({
    id: 'draft-secret',
    title: 'Chennai Secret Draft Report',
    status: 'draft',
    districtId: 'chennai',
    category: 'Education',
    likeEvents: [
      { userId: 'u1', likedAt: TWO_HOURS_AGO },
      { userId: 'u2', likedAt: TWO_HOURS_AGO },
      { userId: 'u3', likedAt: TWO_HOURS_AGO },
      { userId: 'u4', likedAt: TWO_HOURS_AGO },
    ],
  }),
  makeArticle({
    id: 'pending-secret',
    title: 'Chennai Pending Education Submission',
    status: 'pending',
    districtId: 'chennai',
    category: 'Education',
  }),
  makeArticle({
    id: 'rejected-secret',
    title: 'Chennai Rejected Education Report',
    status: 'rejected',
    districtId: 'chennai',
    category: 'Education',
  }),
  makeArticle({
    id: 'removed-secret',
    title: 'Chennai Removed Education Report',
    status: 'removed',
    districtId: 'chennai',
    category: 'Education',
  }),
];

test('isReaderFacingPath shows assistant only on reader-facing routes', () => {
  assert.equal(isReaderFacingPath('/'), true);
  assert.equal(isReaderFacingPath('/trending'), true);
  assert.equal(isReaderFacingPath('/district/chennai'), true);
  assert.equal(isReaderFacingPath('/general'), true);
  assert.equal(isReaderFacingPath('/article/art-101'), true);
  assert.equal(isReaderFacingPath('/saved'), true);
  assert.equal(isReaderFacingPath('/profile'), true);
  assert.equal(isReaderFacingPath('/notifications'), true);

  assert.equal(isReaderFacingPath('/admin'), false);
  assert.equal(isReaderFacingPath('/admin/dashboard'), false);
  assert.equal(isReaderFacingPath('/superadmin'), false);
  assert.equal(isReaderFacingPath('/author/submit'), false);
  assert.equal(isReaderFacingPath('/author/submissions'), false);
  assert.equal(isReaderFacingPath('/login'), false);
  assert.equal(isReaderFacingPath('/register'), false);
});

test('never exposes draft, pending, rejected, or removed articles', () => {
  const res = generateAssistantResponse({
    query: 'Chennai education',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });

  const ids = (res.articles ?? []).map((a) => a.id);
  assert.deepEqual(ids, ['ch-edu-1']);
});

test('trending in Chennai strictly uses rolling 24-hour likes', () => {
  const res = generateAssistantResponse({
    query: "What's trending in Chennai?",
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });

  const ids = (res.articles ?? []).map((a) => a.id);
  // ch-edu-1 has 2 recent likes, ch-health-3 has 1 recent like;
  // ch-env-2 has 900 old lifetime likes and must NOT appear!
  assert.deepEqual(ids, ['ch-edu-1', 'ch-health-3']);
  assert.equal(res.nextContext.lastIntent, 'trending');
  assert.equal(res.nextContext.lastDistrictId, 'chennai');
});

test('breaking news returns only Super Admin authorized approved article', () => {
  const inactiveRes = generateAssistantResponse({
    query: 'Show breaking news.',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });
  assert.equal(inactiveRes.isEmptyState, true);
  assert.equal(inactiveRes.articles, undefined);

  const unauthorizedRes = generateAssistantResponse({
    query: 'Show breaking news.',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: {
      isActive: true,
      headline: 'Draft Alert',
      articleId: 'draft-secret',
      updatedAt: NOW.toISOString(),
      updatedByName: 'Super Admin',
    },
    context: {},
    now: NOW,
  });
  assert.equal(unauthorizedRes.isEmptyState, true);

  const activeRes = generateAssistantResponse({
    query: 'Show breaking news.',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: {
      isActive: true,
      headline: 'Coastal Drive Live',
      articleId: 'ch-env-2',
      updatedAt: NOW.toISOString(),
      updatedByName: 'Super Admin',
    },
    context: {},
    now: NOW,
  });
  assert.deepEqual(
    (activeRes.articles ?? []).map((a) => a.id),
    ['ch-env-2'],
  );
});

test('detects Tamil and English district aliases and categories', () => {
  assert.equal(detectDistrictInQuery('News from Trichy today'), 'tiruchirappalli');
  assert.equal(detectDistrictInQuery('Ooty monsoon alert'), 'nilgiris');
  assert.equal(detectDistrictInQuery('சென்னை கல்வி செய்திகள்'), 'chennai');
  assert.equal(detectCategoryInQuery('சென்னை கல்வி செய்திகள்'), 'Education');
  assert.equal(detectCategoryInQuery('Find healthcare updates'), 'Healthcare');
});

test('supports district and category follow-up context queries', () => {
  const first = generateAssistantResponse({
    query: "What's trending in Chennai?",
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });

  const followUp = generateAssistantResponse({
    query: 'What about Madurai?',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: first.nextContext,
    now: NOW,
  });

  assert.equal(followUp.intent, 'trending');
  assert.deepEqual(
    (followUp.articles ?? []).map((a) => a.id),
    ['mdu-edu-4'],
  );
});

test('education search returns all 4 approved matches so UI shows 3 + Show More', () => {
  const res = generateAssistantResponse({
    query: 'Find education news.',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });

  assert.equal(res.articles?.length, 4);
  assert.ok((res.articles ?? []).every((a) => a.status === 'approved' && a.category === 'Education'));
});

test('extractive article overview, key points, and Q&A stay strictly grounded', () => {
  const target = FIXTURE_ARTICLES[0];
  const overview = extractArticleOverview(target);
  assert.ok(overview.includes('Adyar'));

  const keyPoints = extractArticleKeyPoints(target, 3);
  assert.ok(keyPoints.length >= 2 && keyPoints.length <= 3);
  assert.ok(keyPoints.every((kp) => target.content.some((p) => p.includes(kp))));

  const qaHit = answerArticleQuestion(target, 'What skills do sessions cover?');
  assert.equal(qaHit.matched, true);
  assert.ok(qaHit.sentences.some((s) => s.includes('HTML')));

  const qaMiss = answerArticleQuestion(target, 'What is the ticket price for Mars?');
  assert.equal(qaMiss.matched, false);
  assert.deepEqual(qaMiss.sentences, []);

  const explainRes = generateAssistantResponse({
    query: 'Explain this article.',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    activeArticle: target,
    context: {},
    now: NOW,
  });
  assert.equal(explainRes.intent, 'article_overview');
  assert.equal(explainRes.articleContextId, target.id);
});

test('returns honest empty state when no approved articles match', () => {
  const res = generateAssistantResponse({
    query: 'quantum teleportation cricket stadium',
    articles: FIXTURE_ARTICLES,
    comments: [],
    breakingNews: INACTIVE_BREAKING,
    context: {},
    now: NOW,
  });

  assert.equal(res.isEmptyState, true);
  assert.equal(res.articles, undefined);
});
