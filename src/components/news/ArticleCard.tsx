import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { Article } from '../../types';
import { useApp } from '../../context/AppContext';
import { GENERAL_DISTRICT_ID, getDistrictById, getDistrictName } from '../../mock/districts';
import { formatShortDate, getEstimatedReadTime } from '../../utils/newsLogic';
import { EditorialImage } from '../common/EditorialImage';
import { DistrictMapOutline } from '../common/DistrictMapOutline';

/**
 * Shared responsive CSS Grid classes for uniform article listings across the app:
 * - Desktop (lg+): 3 equal-width columns
 * - Tablet (md):   2 equal-width columns
 * - Mobile:        1 full-width column
 */
export const ARTICLE_GRID_CLASS =
  'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch';

interface ArticleCardProps {
  article: Article;
  /** Compact list item strictly for the narrow Top Stories sidebar column on Home. */
  variant?: 'default' | 'topStory';
}

export function ArticleCard({
  article,
  variant = 'default',
}: ArticleCardProps) {
  const { currentUser, userBookmarks, toggleBookmark } = useApp();

  const readMinutes = getEstimatedReadTime(article);
  const isSaved = currentUser ? userBookmarks.includes(article.id) : false;
  const district = getDistrictById(article.districtId);
  const isStatewide = Boolean(district?.isGeneral);
  const districtLabel = isStatewide ? 'Tamil Nadu' : getDistrictName(article.districtId);
  const outlineDistrictId = isStatewide ? GENERAL_DISTRICT_ID : article.districtId;

  const displayCategory =
    article.category === 'Natural Disasters' ? 'Disaster & Relief' : article.category;

  if (variant === 'topStory') {
    return (
      <article className="group py-3.5 first:pt-2 last:pb-1 flex gap-3.5 items-start">
        <Link
          to={`/article/${article.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="w-[96px] aspect-video shrink-0 overflow-hidden rounded-[3px] bg-[#ECE7DC] dark:bg-[#1E2520]"
        >
          <EditorialImage
            src={article.coverImage}
            alt=""
            className="w-full h-full object-cover"
            fallbackLabel={districtLabel || displayCategory}
          />
        </Link>
        <div className="flex-1 min-w-0">
          <p className="inline-flex items-center gap-1 max-w-full text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#064B2F] dark:text-[#F5C400]">
            <span className="truncate">{districtLabel}</span>
            <DistrictMapOutline
              districtId={outlineDistrictId}
              size={14}
              strokeWidth={1.2}
              className="text-[#064B2F] dark:text-[#F5C400]"
            />
          </p>
          <Link to={`/article/${article.id}`}>
            <h3 className="mt-0.5 font-serif text-[13.5px] font-bold leading-[1.32] text-[#141A15] dark:text-[#F2F4F1] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors line-clamp-3">
              {article.title}
            </h3>
          </Link>
          <p className="mt-1.5 text-[11px] text-[#626B64] dark:text-[#9CA89E] tabular-nums">
            {formatShortDate(article.publishedAt)} · {readMinutes} min read
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col h-full bg-white dark:bg-[#161C18] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] overflow-hidden transition-colors hover:border-[#064B2F]/55 dark:hover:border-[#F5C400]/55">
      {/* 1. Fixed 16:9 image container */}
      <Link
        to={`/article/${article.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block w-full aspect-video shrink-0 overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520]"
      >
        <EditorialImage
          src={article.coverImage}
          alt=""
          className="w-full h-full object-cover"
          fallbackLabel={districtLabel || displayCategory}
        />
      </Link>

      {/* Flex column body ensuring equal height & aligned bottom metadata */}
      <div className="flex-1 flex flex-col p-4 min-w-0">
        {/* 2 & 3. Category label and District name with geographical outline */}
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] min-w-0">
          <span className="text-[#064B2F] dark:text-[#F5C400] truncate">
            {displayCategory}
          </span>
          <span className="text-[#B8B2A3] dark:text-[#4C584F] shrink-0" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 min-w-0 text-[#5C665E] dark:text-[#9FAEA1]">
            <span className="truncate">{districtLabel}</span>
            <DistrictMapOutline
              districtId={outlineDistrictId}
              size={15}
              strokeWidth={1.2}
              className="text-[#064B2F] dark:text-[#7CE0A0]"
            />
          </span>
        </div>

        {/* 4. Headline with consistent maximum height */}
        <Link to={`/article/${article.id}`} className="block mt-2">
          <h3 className="font-serif text-[17px] font-bold leading-[1.3] text-[#141A15] dark:text-[#F2F4F1] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors line-clamp-3 min-h-[3.9em]">
            {article.title}
          </h3>
        </Link>

        {/* 5. Short description with consistent maximum height */}
        <p className="mt-2 mb-4 text-[13.5px] leading-[1.52] text-[#4C554E] dark:text-[#BAC4BC] line-clamp-2 min-h-[3.04em]">
          {article.summary}
        </p>

        {/* 6, 7, 8 & 9. Author, Publication Date, Reading Time, and Bookmark pinned to bottom */}
        <div className="mt-auto pt-3 border-t border-[#EAE4D7] dark:border-[#263029] flex items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[12px] font-semibold text-[#2A332C] dark:text-[#DDE3DD] truncate">
              {article.authorName}
            </p>
            <p className="flex items-center gap-1.5 text-[11px] text-[#626B64] dark:text-[#A4B0A6] tabular-nums whitespace-nowrap">
              <span>{formatShortDate(article.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{readMinutes} min read</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmark(article.id)}
            aria-label={
              isSaved
                ? `Remove bookmark for ${article.title}`
                : `Bookmark ${article.title}`
            }
            aria-pressed={isSaved}
            className={`shrink-0 p-1.5 rounded-[4px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
              isSaved
                ? 'text-[#064B2F] dark:text-[#F5C400] bg-[#EAF1EC] dark:bg-[#193022]'
                : 'text-[#626B64] dark:text-[#9CA89E] hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:bg-[#F3EFE6] dark:hover:bg-[#232B25]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
