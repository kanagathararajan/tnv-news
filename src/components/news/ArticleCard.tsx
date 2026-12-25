import { Link } from 'react-router-dom';
import { Bookmark, Heart, MessageSquare } from 'lucide-react';
import { Article } from '../../types';
import { useApp } from '../../context/AppContext';
import { getDistrictName } from '../../mock/districts';
import {
  formatShortDate,
  getArticleCommentCount,
  getArticleLikeCount,
  getEstimatedReadTime,
} from '../../utils/newsLogic';
import { EditorialImage } from '../common/EditorialImage';

interface ArticleCardProps {
  article: Article;
  variant?: 'lead' | 'standard' | 'horizontal' | 'compact' | 'topStory';
}

export function ArticleCard({
  article,
  variant = 'standard',
}: ArticleCardProps) {
  const { currentUser, comments, userBookmarks, toggleLike, toggleBookmark } = useApp();

  const likeCount = getArticleLikeCount(article);
  const commentCount = getArticleCommentCount(article.id, comments);
  const readMinutes = getEstimatedReadTime(article);
  const isLiked = currentUser ? article.likedByUserIds.includes(currentUser.id) : false;
  const isSaved = currentUser ? userBookmarks.includes(article.id) : false;
  const districtLabel = getDistrictName(article.districtId);

  const displayCategory =
    article.category === 'Natural Disasters' ? 'Disaster & Relief' : article.category;

  if (variant === 'topStory') {
    return (
      <article className="group py-3.5 first:pt-2 last:pb-1 flex gap-3.5 items-start">
        <Link
          to={`/article/${article.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="w-[86px] h-[60px] shrink-0 overflow-hidden rounded-[3px] bg-[#ECE7DC] dark:bg-[#1E2520]"
        >
          <EditorialImage
            src={article.coverImage}
            alt=""
            className="w-full h-full"
            fallbackLabel={districtLabel}
          />
        </Link>
        <div className="flex-1 min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#064B2F] dark:text-[#F5C400] truncate">
            {districtLabel}
          </p>
          <Link to={`/article/${article.id}`}>
            <h3 className="mt-0.5 font-serif text-[13.5px] font-bold leading-[1.32] text-[#141A15] dark:text-[#F2F4F1] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors line-clamp-4">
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

  if (variant === 'compact') {
    return (
      <article className="group py-3.5 border-b border-[#DFD9CC] dark:border-[#29322C] last:border-b-0 flex gap-3.5 items-start">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#626B64] dark:text-[#9CA89E]">
            <span className="font-semibold uppercase tracking-[0.05em] text-[#064B2F] dark:text-[#F5C400]">
              {districtLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatShortDate(article.publishedAt)}</span>
          </div>
          <Link to={`/article/${article.id}`}>
            <h3 className="mt-1 font-serif text-[15px] font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors line-clamp-2">
              {article.title}
            </h3>
          </Link>
          <div className="mt-1.5 flex items-center gap-2.5 text-[11.5px] text-[#626B64] dark:text-[#9BA79D] tabular-nums">
            <span>{article.authorName}</span>
            <span aria-hidden="true">·</span>
            <span>{readMinutes} min read</span>
          </div>
        </div>
        <Link
          to={`/article/${article.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="w-24 h-16 shrink-0 overflow-hidden rounded-[3px] bg-[#ECE7DC] dark:bg-[#1E2520]"
        >
          <EditorialImage
            src={article.coverImage}
            alt=""
            className="w-full h-full"
            fallbackLabel={districtLabel}
          />
        </Link>
      </article>
    );
  }

  if (variant === 'lead') {
    return (
      <article className="group grid grid-cols-1 md:grid-cols-12 bg-white dark:bg-[#161C18] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] overflow-hidden transition-colors hover:border-[#064B2F]/50 dark:hover:border-[#F5C400]/50">
        <Link
          to={`/article/${article.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="md:col-span-6 aspect-[16/10] md:aspect-auto md:min-h-[248px] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520]"
        >
          <EditorialImage
            src={article.coverImage}
            alt=""
            eager
            className="w-full h-full"
            fallbackLabel={districtLabel}
          />
        </Link>
        <div className="md:col-span-6 flex flex-col justify-between p-5 sm:p-6 min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-[0.07em]">
              <span className="text-[#064B2F] dark:text-[#F5C400]">{displayCategory}</span>
              <span className="text-[#B8B2A3] dark:text-[#4C584F]" aria-hidden="true">·</span>
              <span className="text-[#626B64] dark:text-[#9FAEA1]">{districtLabel}</span>
            </div>
            <Link to={`/article/${article.id}`}>
              <h3 className="mt-2 font-serif text-[21px] sm:text-[23px] font-bold leading-[1.22] text-[#141A15] dark:text-white group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors headline-balance">
                {article.title}
              </h3>
            </Link>
            <p className="mt-2.5 text-[14px] text-[#4C554E] dark:text-[#BAC4BC] leading-[1.6] line-clamp-3">
              {article.summary}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#EAE4D7] dark:border-[#263029] flex items-center justify-between gap-3 text-[12px] text-[#626B64] dark:text-[#A4B0A6]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-medium text-[#2A332C] dark:text-[#DDE3DD] truncate">
                {article.authorName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums whitespace-nowrap">{formatShortDate(article.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums whitespace-nowrap">{readMinutes} min read</span>
            </div>
            <button
              type="button"
              onClick={() => toggleBookmark(article.id)}
              aria-label={isSaved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
              aria-pressed={isSaved}
              className={`shrink-0 p-1.5 rounded-[4px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
                isSaved
                  ? 'text-[#064B2F] dark:text-[#F5C400]'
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

  if (variant === 'horizontal') {
    return (
      <article className="group grid grid-cols-1 sm:grid-cols-12 gap-4 bg-white dark:bg-[#161C18] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-3.5 transition-colors hover:border-[#064B2F]/50 dark:hover:border-[#F5C400]/50">
        <Link
          to={`/article/${article.id}`}
          tabIndex={-1}
          aria-hidden="true"
          className="sm:col-span-4 aspect-[16/10] sm:aspect-auto sm:h-full overflow-hidden rounded-[3px] bg-[#ECE7DC] dark:bg-[#1E2520]"
        >
          <EditorialImage
            src={article.coverImage}
            alt=""
            className="w-full h-full"
            fallbackLabel={districtLabel}
          />
        </Link>
        <div className="sm:col-span-8 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#626B64] dark:text-[#9FAEA1]">
              <span className="font-semibold uppercase tracking-[0.06em] text-[#064B2F] dark:text-[#F5C400]">
                {displayCategory}
              </span>
              <span aria-hidden="true">·</span>
              <span>{districtLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatShortDate(article.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{readMinutes} min read</span>
            </div>
            <Link to={`/article/${article.id}`}>
              <h3 className="mt-1.5 font-serif text-lg sm:text-[19px] font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors headline-balance">
                {article.title}
              </h3>
            </Link>
            <p className="mt-1.5 text-[13.5px] text-[#4C554E] dark:text-[#BFC9C1] line-clamp-2 leading-relaxed">
              {article.summary}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#EAE4D7] dark:border-[#263029] flex items-center justify-between gap-2 text-xs text-[#626B64] dark:text-[#A4B0A6]">
            <span className="truncate font-medium">{article.authorName}</span>
            <div className="flex items-center gap-3 shrink-0 tabular-nums">
              <button
                type="button"
                onClick={() => toggleLike(article.id)}
                aria-label={isLiked ? `Unlike ${article.title}` : `Like ${article.title}`}
                className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  isLiked
                    ? 'text-[#064B2F] dark:text-[#F5C400] font-semibold'
                    : 'hover:text-[#064B2F] dark:hover:text-[#F5C400]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                {likeCount}
              </button>
              <Link
                to={`/article/${article.id}#comments`}
                className="inline-flex items-center gap-1 hover:text-[#064B2F] dark:hover:text-[#F5C400]"
                aria-label={`${commentCount} comments`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {commentCount}
              </Link>
              <button
                type="button"
                onClick={() => toggleBookmark(article.id)}
                aria-label={isSaved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
                aria-pressed={isSaved}
                className={`inline-flex items-center cursor-pointer transition-colors ${
                  isSaved
                    ? 'text-[#064B2F] dark:text-[#F5C400]'
                    : 'hover:text-[#064B2F] dark:hover:text-[#F5C400]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col h-full bg-white dark:bg-[#161C18] border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] overflow-hidden transition-colors hover:border-[#064B2F]/50 dark:hover:border-[#F5C400]/50">
      <Link
        to={`/article/${article.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block aspect-[16/10] overflow-hidden bg-[#ECE7DC] dark:bg-[#1E2520]"
      >
        <EditorialImage
          src={article.coverImage}
          alt=""
          className="w-full h-full"
          fallbackLabel={districtLabel}
        />
      </Link>

      <div className="flex-1 flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-[0.06em]">
            <span className="text-[#064B2F] dark:text-[#F5C400] truncate">
              {displayCategory}
            </span>
            <span className="text-[#626B64] dark:text-[#9FAEA1] font-medium normal-case tracking-normal tabular-nums shrink-0">
              {formatShortDate(article.publishedAt)}
            </span>
          </div>

          <Link to={`/article/${article.id}`} className="block mt-1.5">
            <h3 className="font-serif text-[16px] font-bold leading-[1.32] text-[#141A15] dark:text-[#F2F4F1] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] transition-colors line-clamp-4">
              {article.title}
            </h3>
          </Link>
        </div>

        <div className="mt-4 pt-2.5 border-t border-[#EAE4D7] dark:border-[#263029] flex items-center justify-between gap-2 text-[11.5px] text-[#626B64] dark:text-[#A4B0A6]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate font-medium text-[#303932] dark:text-[#D7DDD7]">
              {article.authorName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {readMinutes} min
            </span>
          </div>
          <button
            type="button"
            onClick={() => toggleBookmark(article.id)}
            aria-label={isSaved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
            aria-pressed={isSaved}
            className={`shrink-0 p-1 rounded-[3px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] ${
              isSaved
                ? 'text-[#064B2F] dark:text-[#F5C400]'
                : 'text-[#626B64] dark:text-[#9CA89E] hover:text-[#064B2F] dark:hover:text-[#F5C400]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
