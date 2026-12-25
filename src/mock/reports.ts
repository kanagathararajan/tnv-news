import { ArticleReport } from '../types';

const hoursAgo = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

/**
 * Fictional demonstration Reader Reports referencing real published articles
 * so District Admin desks start with realistic triaged workloads.
 */
export const MOCK_INITIAL_REPORTS: ArticleReport[] = [
  {
    id: 'rpt-301',
    articleId: 'art-101',
    articleTitle:
      'Over 1,800 Volunteers Restore Three-Kilometre Stretch Along Marina Shoreline at Dawn',
    districtId: 'chennai',
    reporterUserId: 'user-reader-1',
    reporterName: 'Ananya Sundaram',
    reporterEmail: 'reader@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Incorrect facts or statistics',
    explanation:
      'The ward volunteer sheet posted at Marina Lighthouse listed approximately 1,450 signed-in participants rather than 1,800. Please verify with the zone coordinator.',
    submittedAt: hoursAgo(2),
    status: 'new',
  },
  {
    id: 'rpt-302',
    articleId: 'art-101',
    articleTitle:
      'Over 1,800 Volunteers Restore Three-Kilometre Stretch Along Marina Shoreline at Dawn',
    districtId: 'chennai',
    reporterUserId: 'user-reader-demo-2',
    reporterName: 'Vigneshwaran T',
    reporterEmail: 'vignesh.civic@tnvnews.demo',
    reporterIsAnonymous: true,
    reason: 'Misleading headline or content',
    explanation:
      'The headline says three-kilometre stretch, while cleanup teams covered select bays between Light House and Pattinapakkam. Clarifying in the subheading would help.',
    submittedAt: hoursAgo(9),
    status: 'under_review',
    reviewedByUserId: 'user-admin-a',
    reviewedByName: 'Priya Narayanan',
    reviewedAt: hoursAgo(6),
  },
  {
    id: 'rpt-303',
    articleId: 'art-101',
    articleTitle:
      'Over 1,800 Volunteers Restore Three-Kilometre Stretch Along Marina Shoreline at Dawn',
    districtId: 'chennai',
    reporterUserId: 'user-reader-demo-3',
    reporterName: 'Deepa Natarajan',
    reporterEmail: 'deepa.n@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Copyright concerns',
    explanation:
      'Confirming whether the dawn shoreline photograph was credited to the original TNV volunteer photographer.',
    submittedAt: hoursAgo(32),
    status: 'resolved',
    reviewedByUserId: 'user-admin-a',
    reviewedByName: 'Priya Narayanan',
    reviewedAt: hoursAgo(20),
    resolutionNote:
      'Verified written consent and photography credit directly with the Chennai chapter media desk.',
  },
  {
    id: 'rpt-304',
    articleId: 'art-102',
    articleTitle:
      'Western Ghats Foothill Volunteers Plant 2,400 Native Saplings Around Coimbatore Wetlands',
    districtId: 'coimbatore',
    reporterUserId: 'user-reader-demo-4',
    reporterName: 'Nandhini Balasubramanian',
    reporterEmail: 'nandhini.b@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Duplicate news',
    explanation:
      'A very similar planting recap from the same wetland cluster appeared last weekend. Please confirm if this is a second phase drive.',
    submittedAt: hoursAgo(4),
    status: 'new',
  },
  {
    id: 'rpt-305',
    articleId: 'art-102',
    articleTitle:
      'Western Ghats Foothill Volunteers Plant 2,400 Native Saplings Around Coimbatore Wetlands',
    districtId: 'coimbatore',
    reporterUserId: 'user-reader-demo-5',
    reporterName: 'Prakash Rajendran',
    reporterEmail: 'prakash.r@tnvnews.demo',
    reporterIsAnonymous: true,
    reason: 'Other',
    explanation:
      'Appreciate the coverage—please add the native sapling species list for school eco-clubs wanting to replicate it.',
    submittedAt: hoursAgo(40),
    status: 'resolved',
    reviewedByUserId: 'user-admin-b',
    reviewedByName: 'Senthil Kumar',
    reviewedAt: hoursAgo(28),
    resolutionNote:
      'Passed species addendum request to the author for the next Coimbatore ecology update.',
  },
  {
    id: 'rpt-306',
    articleId: 'art-104',
    articleTitle:
      'Evening Reading Rooms Across Rural Madurai Mark 500th Student Mentorship Session',
    districtId: 'madurai',
    reporterUserId: 'user-reader-demo-6',
    reporterName: 'Saravanan P',
    reporterEmail: 'saravanan.p@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'False or inaccurate information',
    explanation:
      'One village library listed in paragraph three operates on Tuesday/Thursday evenings rather than daily. Please double-check its schedule.',
    submittedAt: hoursAgo(3),
    status: 'new',
  },
  {
    id: 'rpt-307',
    articleId: 'art-103',
    articleTitle:
      'Monsoon Alert: Nilgiris Volunteer Squads Clear 42 Hillside Drainage Channels Ahead of Heavy Rain',
    districtId: 'nilgiris',
    reporterUserId: 'user-reader-demo-7',
    reporterName: 'Mohanavel K',
    reporterEmail: 'mohan.k@tnvnews.demo',
    reporterIsAnonymous: false,
    reason: 'Incorrect facts or statistics',
    explanation:
      'Statewide alert headline references 42 channels; district volunteer bulletin listed 38 cleared and 4 still underway before noon.',
    submittedAt: hoursAgo(7),
    status: 'escalated',
    reviewedByUserId: 'user-super-admin',
    reviewedByName: 'Aravindhan Balasubramanian',
    reviewedAt: hoursAgo(5),
    escalatedToSuperAdmin: true,
    escalatedAt: hoursAgo(5),
    resolutionNote:
      'Escalated to State Editorial Desk for breaking news fact-check verification.',
  },
];
