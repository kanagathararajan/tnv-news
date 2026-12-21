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
  variant?: 'standard' | 'horizontal' | 'compact';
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

  if (variant === 'compact') {
    return (
      <article className="group py-3.5 border-b border-[#DCE2D9] dark:border-[#29312B] last:border-b-0 flex gap-3 items-start">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#526255] dark:text-[#9CA89E]">
            <span className="font-semibold text-[#176B3A] dark:text-[#FACC15]">
              {districtLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatShortDate(article.publishedAt)}</span>
          </div>
          <Link to={`/article/${article.id}`}>
            <h3 className="mt-1 font-serif text-[15px] font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#176B3A] dark:group-hover:text-[#FACC15] transition-colors line-clamp-2">
              {article.title}
            </h3>
          </Link>
          <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#5B6B5E] dark:text-[#9BA79D] tabular-nums">
            <span>{article.authorName}</span>
            <span>{readMinutes} min read</span>
          </div>
        </div>
        <Link to={`/article/${article.id}`} className="w-20 h-16 shrink-0 overflow-hidden rounded-sm bg-[#EBF1E8] dark:bg-[#1E261F]">
          <EditorialImage
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full transition-transform duration-300 group-hover:scale-105"
            fallbackLabel={districtLabel}
          />
        </Link>
      </article>
    );
  }

  if (variant === 'horizontal') {
    return (
      <article className="group grid grid-cols-1 sm:grid-cols-12 gap-4 bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2A322C] rounded-sm p-3.5 transition-colors hover:border-[#176B3A]/60 dark:hover:border-[#FACC15]/50">
        <Link
          to={`/article/${article.id}`}
          className="sm:col-span-4 aspect-[4/3] sm:aspect-auto sm:h-full overflow-hidden rounded-sm bg-[#EBF1E8] dark:bg-[#1E261F]"
        >
          <EditorialImage
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
            fallbackLabel={districtLabel}
          />
        </Link>
        <div className="sm:col-span-8 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#556357] dark:text-[#9FAEA1]">
              <span className="font-semibold text-[#176B3A] dark:text-[#FACC15]">
                {districtLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{article.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatShortDate(article.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{readMinutes} min read</span>
            </div>
            <Link to={`/article/${article.id}`}>
              <h3 className="mt-1.5 font-serif text-lg sm:text-xl font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#176B3A] dark:group-hover:text-[#FACC15] transition-colors headline-balance">
                {article.title}
              </h3>
            </Link>
            <p className="mt-1.5 text-sm text-[#4A574C] dark:text-[#BFC9C1] line-clamp-2 leading-relaxed">
              {article.summary}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#EAEFEA] dark:border-[#29312B] flex items-center justify-between gap-2 text-xs text-[#556357] dark:text-[#A4B0A6]">
            <span className="truncate font-medium">{article.authorName}</span>
            <div className="flex items-center gap-3 shrink-0 tabular-nums">
              <button
                type="button"
                onClick={() => toggleLike(article.id)}
                aria-label={isLiked ? `Unlike ${article.title}` : `Like ${article.title}`}
                className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  isLiked
                    ? 'text-[#176B3A] dark:text-[#FACC15] font-semibold'
                    : 'hover:text-[#176B3A] dark:hover:text-[#FACC15]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                {likeCount}
              </button>
              <Link
                to={`/article/${article.id}#comments`}
                className="inline-flex items-center gap-1 hover:text-[#176B3A] dark:hover:text-[#FACC15]"
                aria-label={`${commentCount} comments`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {commentCount}
              </Link>
              <button
                type="button"
                onClick={() => toggleBookmark(article.id)}
                aria-label={isSaved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
                className={`inline-flex items-center cursor-pointer transition-colors ${
                  isSaved
                    ? 'text-[#176B3A] dark:text-[#FACC15]'
                    : 'hover:text-[#176B3A] dark:hover:text-[#FACC15]'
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
    <article className="group flex flex-col h-full bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2A322C] rounded-sm overflow-hidden transition-colors hover:border-[#176B3A]/60 dark:hover:border-[#FACC15]/50">
      <Link
        to={`/article/${article.id}`}
        className="block aspect-[16/10] overflow-hidden bg-[#EBF1E8] dark:bg-[#1E261F]"
      >
        <EditorialImage
          src={article.coverImage}
          alt={article.title}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
          fallbackLabel={districtLabel}
        />
      </Link>
      <div className="flex-1 flex flex-col p-4">
        <div className="flex items-center gap-1.5 text-xs text-[#556357] dark:text-[#9FAEA1] whitespace-nowrap overflow-hidden">
          <span className="font-semibold text-[#176B3A] dark:text-[#FACC15] truncate min-w-0 max-w-[48%]">
            {districtLabel}
          </span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="truncate min-w-0">{article.category}</span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="tabular-nums shrink-0">{readMinutes} min</span>
        </div>

        <Link to={`/article/${article.id}`}>
          <h3 className="mt-1.5 font-serif text-[18px] font-bold leading-snug text-[#141A15] dark:text-white group-hover:text-[#176B3A] dark:group-hover:text-[#FACC15] transition-colors line-clamp-2 headline-balance">
            {article.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-[#4A574C] dark:text-[#BFC9C1] line-clamp-2 leading-relaxed flex-1">
          {article.summary}
        </p>

        <div className="mt-4 pt-3 border-t border-[#EAEFEA] dark:border-[#29312B] flex items-center justify-between gap-2 text-xs text-[#556357] dark:text-[#A4B0A6]">
          <span className="truncate font-medium tabular-nums">
            {article.authorName} · {formatShortDate(article.publishedAt)}
          </span>
          <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
            <button
              type="button"
              onClick={() => toggleLike(article.id)}
              aria-label={isLiked ? `Unlike ${article.title}` : `Like ${article.title}`}
              className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                isLiked
                  ? 'text-[#176B3A] dark:text-[#FACC15] font-semibold'
                  : 'hover:text-[#176B3A] dark:hover:text-[#FACC15]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
              {likeCount}
            </button>
            <Link
              to={`/article/${article.id}#comments`}
              className="inline-flex items-center gap-1 hover:text-[#176B3A] dark:hover:text-[#FACC15]"
              aria-label={`${commentCount} comments`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {commentCount}
            </Link>
            <button
              type="button"
              onClick={() => toggleBookmark(article.id)}
              aria-label={isSaved ? `Remove bookmark for ${article.title}` : `Bookmark ${article.title}`}
              className={`inline-flex items-center cursor-pointer transition-colors ${
                isSaved
                  ? 'text-[#176B3A] dark:text-[#FACC15]'
                  : 'hover:text-[#176B3A] dark:hover:text-[#FACC15]'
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
