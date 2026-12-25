import { UserRole, ArticleStatus } from '../types';

export const BRAND_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-21_at_6.51.03_PM_2e043976.jpeg';

export const THEME_COLORS = {
  primaryGreen: '#063F22',
  darkGreen: '#042915',
  deepGreen: '#031F10',
  accentYellow: '#FACC15',
  white: '#FFFFFF',
  lightBg: '#F5F1E6',
  darkBg: '#101512',
} as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  reader: 'Reader',
  volunteer_author: 'Author',
  district_admin: 'District Admin',
  super_admin: 'Super Admin',
};

export const ROLE_SHORT_LABELS: Record<UserRole, string> = {
  reader: 'Reader',
  volunteer_author: 'Author',
  district_admin: 'District Admin',
  super_admin: 'Super Admin',
};

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Draft',
  pending: 'Pending Review',
  approved: 'Approved',
  rejected: 'Rejected',
  removed: 'Removed',
};

export const ALL_NEWS_CATEGORY = 'All News' as const;

export const ARTICLE_CATEGORIES = [
  'Education',
  'Healthcare',
  'Sports',
  'Environment',
  'Natural Disasters',
  'Government Schemes',
  'Social Welfare',
  'Infrastructure',
  'Community Events',
  'Volunteer Activities',
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export const CATEGORY_NAV_ITEMS = [
  ALL_NEWS_CATEGORY,
  ...ARTICLE_CATEGORIES,
] as const;

export type SelectedCategory = (typeof CATEGORY_NAV_ITEMS)[number];

export interface HeaderCategoryItem {
  label: string;
  value: ArticleCategory;
}

export const HEADER_PRIMARY_CATEGORIES: HeaderCategoryItem[] = [
  { label: 'Education', value: 'Education' },
  { label: 'Healthcare', value: 'Healthcare' },
  { label: 'Environment', value: 'Environment' },
  { label: 'Government Schemes', value: 'Government Schemes' },
  { label: 'Disaster & Relief', value: 'Natural Disasters' },
  { label: 'Sports', value: 'Sports' },
];

export const HEADER_MORE_CATEGORIES: HeaderCategoryItem[] = [
  { label: 'Social Welfare', value: 'Social Welfare' },
  { label: 'Infrastructure', value: 'Infrastructure' },
  { label: 'Community Events', value: 'Community Events' },
  { label: 'Volunteer Activities', value: 'Volunteer Activities' },
];

/**
 * Config flag: the exact permission distinction between Reader and Volunteer Author
 * can be toggled centrally when finalized by the project owner.
 */
export const PLATFORM_CONFIG = {
  allowReadersToSubmitArticles: false,
  mockNetworkDelayMs: 220,
  demoNoticeText:
    'Demonstration Edition — Fictional sample reports & simulated frontend authentication. No backend or database connected.',
} as const;
