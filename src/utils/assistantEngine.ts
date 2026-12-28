import { Article } from '../types';
import {
  AssistantConversationContext,
  AssistantQueryInput,
  AssistantQueryProvider,
  AssistantResponse,
} from '../types/assistant';
import {
  getDistrictName,
  OPERATIONAL_DISTRICTS,
} from '../mock/districts';
import { ARTICLE_CATEGORIES } from '../styles/theme';
import {
  dedupeArticlesById,
  getAuthorizedBreakingNewsArticle,
  getLatestDispatches,
  getTrendingArticles,
  sortArticlesByLatest,
} from './newsLogic';

export const ASSISTANT_INITIAL_VISIBLE_COUNT = 3;
export const ASSISTANT_WELCOME_MESSAGE =
  'Vanakkam! Welcome to TNV News Assistant. How can I help you today?';

export const ASSISTANT_SUGGESTED_QUESTIONS = [
  "Show today's news.",
  "What's trending in Chennai?",
  'Show breaking news.',
  'Find education news.',
  'Explain this article.',
] as const;

const READER_FACING_EXCLUDED_PREFIXES = [
  '/admin',
  '/superadmin',
  '/author',
  '/login',
  '/register',
] as const;

export function isReaderFacingPath(pathname: string): boolean {
  const clean = pathname.trim().toLowerCase() || '/';
  return !READER_FACING_EXCLUDED_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`),
  );
}

const DISTRICT_ALIASES: Record<string, string[]> = {
  ariyalur: ['ariyalur', 'அரியலூர்'],
  chengalpattu: ['chengalpattu', 'chengalpet', 'செங்கல்பட்டு'],
  chennai: ['chennai', 'madras', 'சென்னை'],
  coimbatore: ['coimbatore', 'kovai', 'கோயம்புத்தூர்', 'கோவை'],
  cuddalore: ['cuddalore', 'கடலூர்'],
  dharmapuri: ['dharmapuri', 'தர்மபுரி', 'தருமபுரி'],
  dindigul: ['dindigul', 'திண்டுக்கல்'],
  erode: ['erode', 'ஈரோடு'],
  kallakurichi: ['kallakurichi', 'கள்ளக்குறிச்சி'],
  kancheepuram: ['kancheepuram', 'kanchipuram', 'காஞ்சிபுரம்'],
  kanniyakumari: ['kanniyakumari', 'kanyakumari', 'nagercoil', 'கன்னியாகுமரி'],
  karur: ['karur', 'கரூர்'],
  krishnagiri: ['krishnagiri', 'கிருஷ்ணகிரி'],
  madurai: ['madurai', 'மதுரை'],
  mayiladuthurai: ['mayiladuthurai', 'மயிலாடுதுறை'],
  nagapattinam: ['nagapattinam', 'நாகப்பட்டினம்'],
  namakkal: ['namakkal', 'நாமக்கல்'],
  nilgiris: ['nilgiris', 'the nilgiris', 'ooty', 'coonoor', 'நீலகிரி', 'ஊட்டி'],
  perambalur: ['perambalur', 'பெரம்பலூர்'],
  pudukkottai: ['pudukkottai', 'புதுக்கோட்டை'],
  ramanathapuram: ['ramanathapuram', 'ramnad', 'ராமநாதபுரம்'],
  ranipet: ['ranipet', 'ராணிப்பேட்டை'],
  salem: ['salem', 'சேலம்'],
  sivagangai: ['sivagangai', 'sivaganga', 'சிவகங்கை'],
  tenkasi: ['tenkasi', 'தென்காசி'],
  thanjavur: ['thanjavur', 'tanjore', 'தஞ்சாவூர்'],
  theni: ['theni', 'தேனி'],
  thoothukudi: ['thoothukudi', 'tuticorin', 'தூத்துக்குடி'],
  tiruchirappalli: ['tiruchirappalli', 'trichy', 'tiruchi', 'திருச்சிராப்பள்ளி', 'திருச்சி'],
  tirunelveli: ['tirunelveli', 'nellai', 'திருநெல்வேலி', 'நெல்லை'],
  tirupathur: ['tirupathur', 'tirupattur', 'திருப்பத்தூர்'],
  tiruppur: ['tiruppur', 'tirupur', 'திருப்பூர்'],
  tiruvallur: ['tiruvallur', 'thiruvallur', 'திருவள்ளூர்'],
  tiruvarur: ['tiruvarur', 'thiruvarur', 'திருவாரூர்'],
  vellore: ['vellore', 'வேலூர்'],
};

const CATEGORY_ALIASES: Record<string, string[]> = {
  Education: [
    'education',
    'school',
    'schools',
    'college',
    'colleges',
    'student',
    'students',
    'literacy',
    'library',
    'coaching',
    'exam',
    'கல்வி',
    'பள்ளி',
    'மாணவர்',
  ],
  Healthcare: [
    'healthcare',
    'health',
    'hospital',
    'hospitals',
    'medical',
    'clinic',
    'clinics',
    'blood',
    'doctor',
    'vaccine',
    'maternal',
    'மருத்துவம்',
    'சுகாதாரம்',
    'மருத்துவமனை',
  ],
  Sports: [
    'sports',
    'sport',
    'athlete',
    'athletes',
    'youth sports',
    'tournament',
    'cricket',
    'football',
    'kabaddi',
    'match',
    'விளையாட்டு',
  ],
  Environment: [
    'environment',
    'wetland',
    'lake',
    'river',
    'shoreline',
    'marina',
    'mangrove',
    'tree',
    'trees',
    'afforestation',
    'forest',
    'climate',
    'ecology',
    'biodiversity',
    'cleanup',
    'சுற்றுச்சூழல்',
    'மரம்',
    'ஏரி',
  ],
  'Natural Disasters': [
    'natural disasters',
    'natural disaster',
    'disaster',
    'disasters',
    'relief',
    'monsoon',
    'flood',
    'floods',
    'cyclone',
    'heavy rain',
    'rain alert',
    'landslide',
    'drainage',
    'emergency',
    'பேரிடர்',
    'மழை',
    'வெள்ளம்',
    'புயல்',
  ],
  'Government Schemes': [
    'government schemes',
    'government scheme',
    'scheme',
    'schemes',
    'govt',
    'government',
    'policy',
    'subsidy',
    'scholarship',
    'அரசு திட்டம்',
    'திட்டம்',
  ],
  'Social Welfare': [
    'social welfare',
    'welfare',
    'women',
    'child',
    'elderly',
    'artisan',
    'weaver',
    'pension',
    'shelter',
    'சமூக நலன்',
  ],
  Infrastructure: [
    'infrastructure',
    'road',
    'roads',
    'bridge',
    'bridges',
    'solar',
    'water supply',
    'desalination',
    'sanitation',
    'transport',
    'bus',
    'transit',
    'உள்கட்டமைப்பு',
    'சாலை',
  ],
  'Community Events': [
    'community events',
    'community event',
    'event',
    'events',
    'festival',
    'gathering',
    'meetup',
    'exhibition',
    'campaign',
    'நிகழ்வு',
    'நிகழ்ச்சி',
  ],
  'Volunteer Activities': [
    'volunteer activities',
    'volunteer activity',
    'volunteers',
    'volunteer',
    'volunteering',
    'tnv drive',
    'cleanup drive',
    'drive',
    'தன்னார்வ',
    'தன்னார்வலர்',
  ],
};

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'up', 'about', 'into', 'over', 'after', 'is', 'am', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'this', 'that',
  'these', 'those', 'it', 'its', 'me', 'my', 'you', 'your', 'we', 'our', 'they',
  'their', 'what', 'whats', 'which', 'who', 'whom', 'when', 'where', 'why', 'how',
  'show', 'find', 'get', 'give', 'tell', 'list', 'please', 'any', 'some', 'all',
  'more', 'only', 'news', 'article', 'articles', 'story', 'stories', 'report',
  'reports', 'update', 'updates', 'tamil', 'nadu', 'tn', 'tnv', 'explain', 'detail',
  'details', 'say', 'says', 'mention', 'there', 'here', 'just', 'like',
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}\s&-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(normalizedQuery: string, rawTerm: string): boolean {
  const term = normalizeText(rawTerm);
  if (!term) return false;
  // Tamil script characters don't play nicely with ASCII \b word boundaries.
  if (/[^\x00-\x7F]/.test(term)) {
    return normalizedQuery.includes(term);
  }
  const pattern = new RegExp(`(^|\\s)${escapeRegExp(term)}(\\s|$)`, 'i');
  return pattern.test(normalizedQuery);
}

export function detectDistrictInQuery(query: string): string | null {
  const normalized = normalizeText(query);
  if (!normalized) return null;

  // Prefer longest alias match so multi-word names win cleanly.
  let bestMatch: { id: string; length: number } | null = null;
  for (const district of OPERATIONAL_DISTRICTS) {
    const aliases = DISTRICT_ALIASES[district.id] ?? [district.name];
    for (const alias of aliases) {
      if (containsTerm(normalized, alias)) {
        const len = normalizeText(alias).length;
        if (!bestMatch || len > bestMatch.length) {
          bestMatch = { id: district.id, length: len };
        }
      }
    }
  }
  return bestMatch?.id ?? null;
}

export function detectCategoryInQuery(query: string): string | null {
  const normalized = normalizeText(query);
  if (!normalized) return null;

  let bestMatch: { category: string; length: number } | null = null;
  for (const category of ARTICLE_CATEGORIES) {
    const aliases = CATEGORY_ALIASES[category] ?? [category];
    for (const alias of aliases) {
      if (containsTerm(normalized, alias)) {
        const len = normalizeText(alias).length;
        if (!bestMatch || len > bestMatch.length) {
          bestMatch = { category, length: len };
        }
      }
    }
  }
  return bestMatch?.category ?? null;
}

function extractKeywords(query: string, excludedTerms: string[] = []): string[] {
  const excludedSet = new Set<string>();
  for (const term of excludedTerms) {
    for (const token of normalizeText(term).split(' ')) {
      if (token) excludedSet.add(token);
    }
  }
  return normalizeText(query)
    .split(' ')
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token) && !excludedSet.has(token));
}

function splitIntoSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
  if (!matches) return [cleaned];
  return matches.map((s) => s.trim()).filter((s) => s.length >= 20);
}

/**
 * Pure extractive overview built strictly from the article's summary and
 * opening body sentence(s). Never invents facts beyond the article text.
 */
export function extractArticleOverview(article: Article): string {
  const summary = article.summary?.trim() ?? '';
  const bodySentences = article.content.flatMap((p) => splitIntoSentences(p));

  if (summary && bodySentences.length > 0) {
    const firstBody = bodySentences[0];
    const summaryNorm = normalizeText(summary);
    const bodyNorm = normalizeText(firstBody);
    if (!summaryNorm.includes(bodyNorm.slice(0, 40))) {
      return `${summary} ${firstBody}`;
    }
    return summary;
  }

  if (summary) return summary;
  return bodySentences.slice(0, 2).join(' ') || article.title;
}

/**
 * Pure extractive key-point selector picking up to `limit` distinct,
 * information-dense sentences directly from the article's content.
 */
export function extractArticleKeyPoints(article: Article, limit = 4): string[] {
  const sentences = article.content.flatMap((p) => splitIntoSentences(p));
  if (sentences.length === 0) {
    return article.summary?.trim() ? [article.summary.trim()] : [article.title];
  }

  const titleTokens = new Set(extractKeywords(article.title));
  const scored = sentences.map((sentence, index) => {
    const norm = normalizeText(sentence);
    const tokens = extractKeywords(sentence);
    let score = 0;

    // Slight boost for lead sentences and facts containing numbers/dates/quantities.
    if (index === 0) score += 3;
    if (index === 1) score += 1.5;
    if (/\d/.test(sentence)) score += 2.2;
    for (const token of tokens) {
      if (titleTokens.has(token)) score += 0.8;
    }
    // Prefer crisp sentences (not tiny fragments or sprawling walls of text).
    if (sentence.length >= 55 && sentence.length <= 210) score += 1.2;
    if (norm.length < 30) score -= 2;

    return { sentence, index, score };
  });

  const top = scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .sort((a, b) => a.index - b.index);

  return top.map((item) => item.sentence);
}

/**
 * Extractive Q&A over a single article: returns up to 3 verbatim sentences
 * that share query keywords with the user's question.
 */
export function answerArticleQuestion(
  article: Article,
  query: string,
): { matched: boolean; sentences: string[] } {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) {
    return { matched: false, sentences: [] };
  }

  const pool = [
    ...(article.summary ? splitIntoSentences(article.summary) : []),
    ...article.content.flatMap((p) => splitIntoSentences(p)),
  ];

  // Deduplicate identical sentences preserving original order.
  const seen = new Set<string>();
  const uniqueSentences = pool.filter((s) => {
    const key = normalizeText(s);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const scored = uniqueSentences
    .map((sentence, index) => {
      const norm = normalizeText(sentence);
      let hits = 0;
      for (const kw of keywords) {
        if (norm.includes(kw)) hits += 1;
      }
      return { sentence, index, hits };
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.index - b.index)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index);

  return {
    matched: scored.length > 0,
    sentences: scored.map((item) => item.sentence),
  };
}

function scoreArticleMatch(article: Article, keywords: string[]): number {
  if (keywords.length === 0) return 0;
  const titleNorm = normalizeText(article.title);
  const summaryNorm = normalizeText(article.summary);
  const contentNorm = normalizeText(article.content.join(' '));
  const categoryNorm = normalizeText(article.category);
  const districtNorm = normalizeText(getDistrictName(article.districtId));

  let score = 0;
  for (const kw of keywords) {
    if (titleNorm.includes(kw)) score += 6;
    if (districtNorm.includes(kw)) score += 5;
    if (categoryNorm.includes(kw)) score += 4;
    if (summaryNorm.includes(kw)) score += 3;
    if (contentNorm.includes(kw)) score += 1.5;
  }
  return score;
}

function isGreeting(normalized: string): boolean {
  return /^(hi|hello|hey|vanakkam|vanakam|namaste|good morning|good afternoon|good evening|வணக்கம்)(\s+(tnv|assistant|bot))?$/.test(
    normalized,
  );
}

function isHelpQuery(normalized: string): boolean {
  return /\b(help|what can you do|how to use|commands|options)\b/.test(normalized);
}

function isBreakingQuery(normalized: string): boolean {
  return /\b(breaking|urgent|alert|live news)\b/.test(normalized) || normalized.includes('பிரேக்கிங்');
}

function isTrendingQuery(normalized: string): boolean {
  return (
    /\b(trending|popular|most liked|top liked|hot)\b/.test(normalized) ||
    normalized.includes('டிரெண்டிங்') ||
    normalized.includes('பிரபலம்')
  );
}

function isLatestQuery(normalized: string): boolean {
  return (
    /\b(today|todays|latest|recent|newest|fresh|new news|current)\b/.test(normalized) ||
    normalized.includes('இன்று') ||
    normalized.includes('புதிய') ||
    normalized.includes('சமீபத்திய')
  );
}

function isArticleOverviewQuery(normalized: string): boolean {
  return (
    /\b(explain this article|overview|summarize|summary|short overview|tell me about this article|what is this article about|this article)\b/.test(
      normalized,
    ) ||
    normalized.includes('சுருக்கம்') ||
    normalized.includes('விளக்கு')
  );
}

function isArticleKeyPointsQuery(normalized: string): boolean {
  return (
    /\b(key points|keypoints|highlights|main points|takeaways|bullets|bullet points)\b/.test(
      normalized,
    ) || normalized.includes('முக்கிய')
  );
}

function isShortFollowUp(normalized: string): boolean {
  const words = normalized.split(' ').filter(Boolean);
  return (
    words.length <= 5 ||
    /\b(what about|how about|and in|also in|show only|filter by|same for)\b/.test(normalized)
  );
}

function getDistrictOrCategoryFollowUps(districtId?: string | null, category?: string | null): string[] {
  const districtName = districtId ? getDistrictName(districtId) : null;
  if (districtName && category) {
    return [
      `Latest in ${districtName}`,
      `Trending in ${districtName}`,
      'Show breaking news.',
    ];
  }
  if (districtName) {
    return [
      `What's trending in ${districtName}?`,
      `Education in ${districtName}`,
      "Show today's news.",
    ];
  }
  if (category) {
    return [
      `${category} in Chennai`,
      `${category} in Madurai`,
      'Show breaking news.',
    ];
  }
  return ["Show today's news.", "What's trending in Chennai?", 'Show breaking news.'];
}

export function generateAssistantResponse(input: AssistantQueryInput): AssistantResponse {
  const {
    query,
    articles,
    comments,
    breakingNews,
    activeArticle,
    context,
    now = new Date(),
  } = input;

  const trimmed = query.trim();
  const normalized = normalizeText(trimmed);

  // Strictly approved, publicly visible articles only.
  const approvedArticles = dedupeArticlesById(
    articles.filter((a) => a.status === 'approved'),
  );
  const safeActiveArticle =
    activeArticle && activeArticle.status === 'approved' ? activeArticle : null;

  if (!trimmed) {
    return {
      intent: 'help',
      text: 'Type a question about Tamil Nadu news, districts, categories, or tap a suggestion below.',
      suggestedFollowUps: [...ASSISTANT_SUGGESTED_QUESTIONS.slice(0, 4)],
      nextContext: context,
    };
  }

  // 1. Greeting
  if (isGreeting(normalized)) {
    return {
      intent: 'greeting',
      text: 'Vanakkam! Ask me for today’s news, trending stories, breaking alerts, district updates, or category reports across Tamil Nadu.',
      suggestedFollowUps: [...ASSISTANT_SUGGESTED_QUESTIONS.slice(0, 4)],
      nextContext: context,
    };
  }

  // 2. Help
  if (isHelpQuery(normalized)) {
    return {
      intent: 'help',
      text: 'I can search approved TNV News reports by district, category, keywords, breaking alerts, latest updates, or 24-hour trending likes. Open any published article to get a short overview or key points from its content.',
      suggestedFollowUps: [...ASSISTANT_SUGGESTED_QUESTIONS.slice(0, 4)],
      nextContext: context,
    };
  }

  // 3. Explicit Article Context requests (overview, key points, or "explain this article")
  const wantsOverview = isArticleOverviewQuery(normalized);
  const wantsKeyPoints = isArticleKeyPointsQuery(normalized);

  if (wantsKeyPoints) {
    if (!safeActiveArticle) {
      return {
        intent: 'article_key_points',
        text: 'Open any published article and click "Ask about this article" to extract key points directly from its report.',
        isEmptyState: true,
        suggestedFollowUps: ["Show today's news.", 'Show breaking news.'],
        nextContext: context,
      };
    }
    const keyPoints = extractArticleKeyPoints(safeActiveArticle, 4);
    return {
      intent: 'article_key_points',
      text: `Here are key points extracted directly from “${safeActiveArticle.title}”:`,
      keyPoints,
      articleContextTitle: safeActiveArticle.title,
      articleContextId: safeActiveArticle.id,
      note: 'Extracted verbatim from the published article content.',
      suggestedFollowUps: ['Short overview', 'Show breaking news.'],
      nextContext: {
        ...context,
        lastIntent: 'article_key_points',
        activeArticleId: safeActiveArticle.id,
      },
    };
  }

  if (wantsOverview) {
    if (!safeActiveArticle) {
      return {
        intent: 'article_overview',
        text: 'To explain an article, open any published story on TNV News and click the "Ask about this article" button inside the page.',
        isEmptyState: true,
        suggestedFollowUps: ["Show today's news.", "What's trending in Chennai?", 'Show breaking news.'],
        nextContext: context,
      };
    }
    const overview = extractArticleOverview(safeActiveArticle);
    return {
      intent: 'article_overview',
      text: overview,
      articleContextTitle: safeActiveArticle.title,
      articleContextId: safeActiveArticle.id,
      note: 'Short overview extracted from the published article summary and opening report.',
      suggestedFollowUps: ['Key points', `More from ${getDistrictName(safeActiveArticle.districtId)}`],
      nextContext: {
        ...context,
        lastIntent: 'article_overview',
        activeArticleId: safeActiveArticle.id,
      },
    };
  }

  // 4. Breaking News (strictly authorized Breaking News only)
  if (isBreakingQuery(normalized)) {
    const breakingArticle = getAuthorizedBreakingNewsArticle(breakingNews, approvedArticles);
    if (!breakingArticle) {
      return {
        intent: 'breaking',
        text: 'There is no active Breaking News alert authorized right now.',
        isEmptyState: true,
        note: 'Only Super Admin–authorized approved reports appear as Breaking News.',
        suggestedFollowUps: ["Show today's news.", "What's trending in Chennai?"],
        nextContext: { ...context, lastIntent: 'breaking' },
      };
    }
    return {
      intent: 'breaking',
      text: breakingNews.headline?.trim()
        ? `Active Breaking News: ${breakingNews.headline}`
        : 'Here is the current authorized Breaking News report:',
      articles: [breakingArticle],
      note: 'Authorized live breaking news dispatch.',
      suggestedFollowUps: ["Show today's news.", `More from ${getDistrictName(breakingArticle.districtId)}`],
      nextContext: {
        ...context,
        lastIntent: 'breaking',
        lastDistrictId: breakingArticle.districtId,
      },
    };
  }

  // Detect district, category, and keywords
  const detectedDistrict = detectDistrictInQuery(trimmed);
  const detectedCategory = detectCategoryInQuery(trimmed);
  const wantsTrending = isTrendingQuery(normalized);
  const wantsLatest = isLatestQuery(normalized);
  const followUpLike = isShortFollowUp(normalized);

  // Preserve district/category context on concise follow-up queries
  let effectiveDistrict = detectedDistrict;
  let effectiveCategory = detectedCategory;
  let effectiveTrending = wantsTrending;
  let effectiveLatest = wantsLatest;

  if (followUpLike) {
    if (detectedDistrict && !detectedCategory && !wantsTrending && !wantsLatest) {
      if (context.lastIntent === 'trending') {
        effectiveTrending = true;
      } else if (context.lastCategory && context.lastIntent === 'category') {
        effectiveCategory = context.lastCategory;
      }
    } else if (!detectedDistrict && detectedCategory && !wantsTrending && !wantsLatest) {
      if (context.lastDistrictId && (context.lastIntent === 'district' || context.lastIntent === 'category')) {
        effectiveDistrict = context.lastDistrictId;
      }
    }
  }

  // 5. Trending News (preserves rolling 24-hour likeEvents logic strictly)
  if (effectiveTrending) {
    const trendingAll = getTrendingArticles(approvedArticles, now, comments);
    const filteredTrending = trendingAll.filter((art) => {
      if (effectiveDistrict && art.districtId !== effectiveDistrict) return false;
      if (effectiveCategory && art.category !== effectiveCategory) return false;
      return true;
    });

    const scopeLabel = [
      effectiveCategory ?? null,
      effectiveDistrict ? `in ${getDistrictName(effectiveDistrict)}` : 'across Tamil Nadu',
    ]
      .filter(Boolean)
      .join(' ');

    if (filteredTrending.length === 0) {
      const followUps = effectiveDistrict
        ? [`Latest in ${getDistrictName(effectiveDistrict)}`, 'Trending across Tamil Nadu', "Show today's news."]
        : ["Show today's news.", 'Find education news.'];

      return {
        intent: 'trending',
        text: `No articles ${scopeLabel} have received likes within the last 24 hours, so nothing is currently trending there.`,
        isEmptyState: true,
        note: 'Trending strictly ranks approved articles by likes received in the rolling 24-hour window.',
        suggestedFollowUps: followUps,
        nextContext: {
          ...context,
          lastIntent: 'trending',
          lastDistrictId: effectiveDistrict ?? undefined,
          lastCategory: effectiveCategory ?? undefined,
        },
      };
    }

    return {
      intent: 'trending',
      text: `Here are the top trending reports ${scopeLabel}:`,
      articles: filteredTrending,
      note: 'Ranked by active likes received within the last 24 hours.',
      suggestedFollowUps: getDistrictOrCategoryFollowUps(effectiveDistrict, effectiveCategory),
      nextContext: {
        ...context,
        lastIntent: 'trending',
        lastDistrictId: effectiveDistrict ?? undefined,
        lastCategory: effectiveCategory ?? undefined,
      },
    };
  }

  // 6. Latest / Today's News
  if (effectiveLatest) {
    const basePool = approvedArticles.filter((art) => {
      if (effectiveDistrict && art.districtId !== effectiveDistrict) return false;
      if (effectiveCategory && art.category !== effectiveCategory) return false;
      return true;
    });

    const last24h = getLatestDispatches(basePool, now);
    const scopeLabel = [
      effectiveCategory ?? null,
      effectiveDistrict ? `from ${getDistrictName(effectiveDistrict)}` : 'across Tamil Nadu',
    ]
      .filter(Boolean)
      .join(' ');

    if (last24h.length > 0) {
      return {
        intent: 'latest',
        text: `Here are the latest approved reports published in the last 24 hours ${scopeLabel}:`,
        articles: last24h,
        note: 'Showing approved articles published within the last 24 hours.',
        suggestedFollowUps: getDistrictOrCategoryFollowUps(effectiveDistrict, effectiveCategory),
        nextContext: {
          ...context,
          lastIntent: 'latest',
          lastDistrictId: effectiveDistrict ?? undefined,
          lastCategory: effectiveCategory ?? undefined,
        },
      };
    }

    const sortedRecent = sortArticlesByLatest(basePool);
    if (sortedRecent.length === 0) {
      return {
        intent: 'latest',
        text: `I couldn't find any approved reports ${scopeLabel}.`,
        isEmptyState: true,
        suggestedFollowUps: ["Show today's news.", 'Show breaking news.'],
        nextContext: {
          ...context,
          lastIntent: 'latest',
          lastDistrictId: effectiveDistrict ?? undefined,
          lastCategory: effectiveCategory ?? undefined,
        },
      };
    }

    return {
      intent: 'latest',
      text: `No new reports were published in the last 24 hours ${scopeLabel}. Here are the most recent approved articles:`,
      articles: sortedRecent,
      note: 'Sorted by latest publication date.',
      suggestedFollowUps: getDistrictOrCategoryFollowUps(effectiveDistrict, effectiveCategory),
      nextContext: {
        ...context,
        lastIntent: 'latest',
        lastDistrictId: effectiveDistrict ?? undefined,
        lastCategory: effectiveCategory ?? undefined,
      },
    };
  }

  // 7. District and/or Category filtering
  if (effectiveDistrict || effectiveCategory) {
    const matched = sortArticlesByLatest(
      approvedArticles.filter((art) => {
        if (effectiveDistrict && art.districtId !== effectiveDistrict) return false;
        if (effectiveCategory && art.category !== effectiveCategory) return false;
        return true;
      }),
    );

    // Optional keyword refinement within the matched district/category
    const excludedTerms: string[] = [];
    if (effectiveDistrict) {
      excludedTerms.push(...(DISTRICT_ALIASES[effectiveDistrict] ?? [getDistrictName(effectiveDistrict)]));
    }
    if (effectiveCategory) {
      excludedTerms.push(...(CATEGORY_ALIASES[effectiveCategory] ?? [effectiveCategory]));
    }
    const extraKeywords = extractKeywords(trimmed, excludedTerms);
    const refined =
      extraKeywords.length > 0
        ? matched
            .map((art) => ({ art, score: scoreArticleMatch(art, extraKeywords) }))
            .filter((item) => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((item) => item.art)
        : matched;

    const finalResults = refined.length > 0 ? refined : extraKeywords.length > 0 ? [] : matched;
    const scopeLabel = [
      effectiveCategory ? `${effectiveCategory} news` : 'news',
      effectiveDistrict ? `from ${getDistrictName(effectiveDistrict)}` : 'across Tamil Nadu',
    ].join(' ');

    if (finalResults.length === 0) {
      return {
        intent: effectiveDistrict ? 'district' : 'category',
        text: `No approved ${scopeLabel} matched your query.`,
        isEmptyState: true,
        suggestedFollowUps: getDistrictOrCategoryFollowUps(effectiveDistrict, effectiveCategory),
        nextContext: {
          ...context,
          lastIntent: effectiveDistrict ? 'district' : 'category',
          lastDistrictId: effectiveDistrict ?? undefined,
          lastCategory: effectiveCategory ?? undefined,
        },
      };
    }

    return {
      intent: effectiveDistrict ? 'district' : 'category',
      text: `Here is the latest approved ${scopeLabel}:`,
      articles: finalResults,
      suggestedFollowUps: getDistrictOrCategoryFollowUps(effectiveDistrict, effectiveCategory),
      nextContext: {
        ...context,
        lastIntent: effectiveDistrict ? 'district' : 'category',
        lastDistrictId: effectiveDistrict ?? undefined,
        lastCategory: effectiveCategory ?? undefined,
      },
    };
  }

  // 8. If an article context is active, try extractive Q&A against that article first
  if (safeActiveArticle) {
    const qa = answerArticleQuestion(safeActiveArticle, trimmed);
    if (qa.matched) {
      return {
        intent: 'article_qa',
        text: `From “${safeActiveArticle.title}”:`,
        keyPoints: qa.sentences,
        articleContextTitle: safeActiveArticle.title,
        articleContextId: safeActiveArticle.id,
        note: 'Relevant sentences extracted directly from this published article.',
        suggestedFollowUps: ['Short overview', 'Key points'],
        nextContext: {
          ...context,
          lastIntent: 'article_qa',
          activeArticleId: safeActiveArticle.id,
        },
      };
    }
  }

  // 9. Keyword search across approved article headlines, summaries, and content
  const keywords = extractKeywords(trimmed);
  if (keywords.length > 0) {
    const scored = approvedArticles
      .map((art) => ({ art, score: scoreArticleMatch(art, keywords) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.art.publishedAt).getTime() - new Date(a.art.publishedAt).getTime();
      })
      .map((item) => item.art);

    if (scored.length > 0) {
      return {
        intent: 'search',
        text: `I found ${scored.length} approved ${scored.length === 1 ? 'article' : 'articles'} matching “${trimmed}”:`,
        articles: scored,
        suggestedFollowUps: ["Show today's news.", 'Show breaking news.'],
        nextContext: { ...context, lastIntent: 'search' },
      };
    }
  }

  // 10. Honest empty state when nothing matches (or active article doesn't contain the asked detail)
  if (safeActiveArticle) {
    return {
      intent: 'fallback',
      text: `I couldn't find that detail in “${safeActiveArticle.title}” or other published TNV News reports. Try requesting a short overview or key points from the article.`,
      isEmptyState: true,
      articleContextTitle: safeActiveArticle.title,
      articleContextId: safeActiveArticle.id,
      suggestedFollowUps: ['Short overview', 'Key points', "Show today's news."],
      nextContext: context,
    };
  }

  return {
    intent: 'fallback',
    text: `I couldn't find any approved TNV News articles matching “${trimmed}”. Try asking about a Tamil Nadu district (like Chennai or Madurai), a category (like Education or Environment), trending news, or breaking alerts.`,
    isEmptyState: true,
    suggestedFollowUps: [
      "Show today's news.",
      "What's trending in Chennai?",
      'Find education news.',
    ],
    nextContext: context,
  };
}

/**
 * Default local frontend-only query provider. Can later be swapped with an
 * API-backed provider implementing `AssistantQueryProvider`.
 */
export const localAssistantProvider: AssistantQueryProvider = {
  respond: generateAssistantResponse,
};
