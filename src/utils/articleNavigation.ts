import { District } from '../types';

/**
 * Resolves the destination path for the "More from [District Name]" link on
 * article detail pages.
 * - Statewide / general Tamil Nadu articles navigate to `/general`.
 * - Operational district articles navigate to `/district/:slug`.
 * - Unknown districts fall back safely to `/`.
 */
export function getMoreFromDistrictRoute(
  district?: Pick<District, 'slug' | 'isGeneral'>,
): string {
  if (!district) return '/';
  if (district.isGeneral) return '/general';
  return `/district/${district.slug}`;
}

/**
 * Returns true when React Router's session history state indicates there is at
 * least one internal entry behind the current route (`idx > 0`).
 */
export function hasInternalHistory(historyState: unknown): boolean {
  if (typeof historyState !== 'object' || historyState === null) return false;
  const idx = (historyState as { idx?: unknown }).idx;
  return typeof idx === 'number' && Number.isFinite(idx) && idx > 0;
}
