import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Bookmark, Flag, Heart, Share2, MessageSquare, CornerDownRight, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDistrictById, getDistrictName } from '../../mock/districts';
import {
  canUserEditArticle,
  canUserViewArticle,
  formatRelativeTime,
  formatShortDate,
  getArticleCommentCount,
  getArticleLikeCount,
} from '../../utils/newsLogic';
import { EditorialImage } from '../../components/common/EditorialImage';
import { ArticleCard } from '../../components/news/ArticleCard';
import { ReportArticleModal } from '../../components/news/ReportArticleModal';
import { EmptyState, LoadingSkeleton } from '../../components/common/States';
import { RoleBadge, StatusBadge } from '../../components/common/StatusBadge';

export function ArticleDetailPage() {
  const { id } = useParams();
  const {
    isHydrating,
    articles,
    comments,
    currentUser,
    userBookmarks,
    toggleLike,
    toggleBookmark,
    addComment,
    addReply,
    pushToast,
  } = useApp();

  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const rawArticle = articles.find((a) => a.id === id);
  const isAuthorizedToView = canUserViewArticle(currentUser, rawArticle);
  const article = isAuthorizedToView ? rawArticle : undefined;
  const isApproved = article?.status === 'approved';

  const articleComments = useMemo(
    () => (isApproved ? comments.filter((c) => c.articleId === id) : []),
    [comments, id, isApproved],
  );

  const sameDistrictArticles = useMemo(() => {
    if (!article || !isApproved) return [];
    return articles
      .filter(
        (a) =>
          a.status === 'approved' &&
          a.id !== article.id &&
          a.districtId === article.districtId,
      )
      .slice(0, 3);
  }, [articles, article, isApproved]);

  const relatedArticles = useMemo(() => {
    if (!article || !isApproved) return [];
    return articles
      .filter(
        (a) =>
          a.status === 'approved' &&
          a.id !== article.id &&
          a.districtId !== article.districtId,
      )
      .slice(0, 3);
  }, [articles, article, isApproved]);

  if (isHydrating) {
    return (
      <div className="max-w-[780px] mx-auto py-6">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!article) {
    return (
      <EmptyState
        title="Article not found"
        description="The requested article is unavailable or requires authorized access."
        action={
          <Link to="/" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white">
            Back to Home
          </Link>
        }
      />
    );
  }

  const canEdit = canUserEditArticle(currentUser, article);

  const district = getDistrictById(article.districtId);
  const districtName = getDistrictName(article.districtId);
  const likes = getArticleLikeCount(article);
  const totalComments = getArticleCommentCount(article.id, comments);
  const isLiked = currentUser ? article.likedByUserIds.includes(currentUser.id) : false;
  const isSaved = currentUser ? userBookmarks.includes(article.id) : false;

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (addComment(article.id, commentText)) {
      setCommentText('');
    }
  };

  const handleReplySubmit = (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    if (addReply(commentId, replyText)) {
      setReplyText('');
      setReplyingTo(null);
    }
  };

  const handleShare = () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    pushToast('Link copied', 'Share link ready for pasting.', 'info');
  };

  return (
    <div className="space-y-12">
      <div className="max-w-[780px] mx-auto">
        <Link
          to={district?.isGeneral ? '/general' : `/district/${district?.slug ?? 'chennai'}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          More from {districtName}
        </Link>

        {/* Authorized Preview Banner for unpublished articles */}
        {!isApproved && (
          <div
            role="status"
            className="mb-6 p-4 rounded-sm bg-[#FEF9E6] dark:bg-[#2F250B] border border-[#F2DC86] dark:border-[#6A5212] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={article.status} />
                <span className="text-xs font-semibold text-[#714D00] dark:text-[#FACC15]">
                  Authorized Preview — Not Published
                </span>
              </div>
              <p className="text-xs text-[#6B4A00] dark:text-[#E5D38E]">
                This article is visible only to authorized reviewers or its author. Reader engagement and reporting actions are disabled until approved.
              </p>
              {article.status === 'rejected' && article.rejectionReason && (
                <p className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] pt-0.5">
                  Rejection feedback: {article.rejectionReason}
                </p>
              )}
            </div>
            {canEdit && (
              <Link
                to={`/author?edit=${article.id}`}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-sm bg-[#063F22] text-white hover:bg-[#042915] whitespace-nowrap"
              >
                Edit Submission
              </Link>
            )}
          </div>
        )}

        {/* Article header */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
            <span>{districtName}</span>
            <span className="text-[#9AA89C]" aria-hidden="true">·</span>
            <span className="text-[#4F5D51] dark:text-[#A4B0A6]">{article.category}</span>
            <span className="text-[#9AA89C]" aria-hidden="true">·</span>
            <span className="text-[#4F5D51] dark:text-[#A4B0A6] tabular-nums">
              {article.readTimeMinutes} min read
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.15] text-[#141A15] dark:text-white headline-balance">
            {article.title}
          </h1>

          <p className="text-lg text-[#445246] dark:text-[#C2CCC4] leading-relaxed">
            {article.summary}
          </p>

          <div className="py-4 border-y border-[#DCE2D9] dark:border-[#2C352E] flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-[#141A15] dark:text-white">
                {article.authorName}
              </p>
              <p className="text-xs text-[#556357] dark:text-[#9FAEA1]">
                {article.authorDesignation} ·{' '}
                {isApproved
                  ? `Published ${formatShortDate(article.publishedAt)}`
                  : `Submitted ${formatShortDate(article.submittedAt)}`}
              </p>
            </div>

            {isApproved && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleLike(article.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border transition-colors cursor-pointer tabular-nums ${
                    isLiked
                      ? 'bg-[#063F22] text-white border-[#176B3A]'
                      : 'border-[#CFD8CE] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:border-[#176B3A]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                  {likes}
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(article.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#FACC15] text-[#111812] border-[#EAB308]'
                      : 'border-[#CFD8CE] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:border-[#176B3A]'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] border border-[#CFD8CE] dark:border-[#39423A] text-[#2C3A2F] dark:text-[#DCE4DD] hover:border-[#064B2F] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] border border-[#DFD9CC] dark:border-[#39423A] text-[#626B64] dark:text-[#B5C0B7] hover:border-[#B91C1C]/60 hover:text-[#991B1B] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#311717] transition-colors cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Report Article
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Lead photo */}
        <figure className="my-7">
          <div className="aspect-[16/10] overflow-hidden rounded-sm bg-[#EBF1E8] dark:bg-[#1E261F] border border-[#DCE2D9] dark:border-[#2B332C]">
            <EditorialImage
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full"
              fallbackLabel={districtName}
            />
          </div>
          <figcaption className="mt-2 text-xs font-serif italic text-[#5B6B5E] dark:text-[#9CA89E]">
            {article.imageCaption}
          </figcaption>
        </figure>

        {/* Editorial Body */}
        <article className="editorial-prose text-[16px] sm:text-[17px] text-[#222B23] dark:text-[#E1E7E2] max-w-[68ch] mx-auto">
          {article.content.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </article>

        {/* Notice */}
        <div className="mt-8 p-3.5 rounded-sm bg-[#F2F6F0] dark:bg-[#1B211C] border border-[#DCE2D9] dark:border-[#2B332C] text-xs text-[#4F5D51] dark:text-[#A4B0A6]">
          Sample editorial dispatch created for TNV News Phase 1 demonstration. Not a real news report.
        </div>

        {/* Comments & Threaded Replies (approved published articles only) */}
        {isApproved && (
        <section id="comments" className="mt-12 pt-8 border-t-2 border-[#176B3A] dark:border-[#FACC15] space-y-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#176B3A] dark:text-[#FACC15]" />
            <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
              Reader Discussion ({totalComments})
            </h2>
          </div>

          <form onSubmit={handleCommentSubmit} className="space-y-3">
            <label htmlFor="new-comment" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="new-comment"
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                currentUser
                  ? 'Share a constructive comment on this report…'
                  : 'Write a comment (you will be prompted to sign in to post)…'
              }
              className="w-full p-3 text-sm rounded-sm bg-white dark:bg-[#1A1E1B] border border-[#CFD8CE] dark:border-[#344036] text-[#141A15] dark:text-[#EEF2EC] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] hover:bg-[#042915] text-white cursor-pointer"
              >
                Post Comment
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {articleComments.length === 0 ? (
              <p className="text-sm text-[#5B6B5E] dark:text-[#9CA89E]">
                Be the first reader to comment on this dispatch.
              </p>
            ) : (
              articleComments.map((cmt) => (
                <div
                  key={cmt.id}
                  className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#141A15] dark:text-white">
                        {cmt.authorName}
                      </span>
                      <RoleBadge role={cmt.authorRole} />
                    </div>
                    <span className="text-xs text-[#647366] dark:text-[#929F94] tabular-nums">
                      {formatRelativeTime(cmt.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#2C3A2F] dark:text-[#D5DDD6] leading-relaxed">
                    {cmt.content}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(replyingTo === cmt.id ? null : cmt.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B3A] dark:text-[#FACC15] hover:underline cursor-pointer"
                  >
                    <CornerDownRight className="h-3.5 w-3.5" />
                    Reply
                  </button>

                  {replyingTo === cmt.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, cmt.id)}
                      className="mt-2 pt-3 border-t border-[#E7ECE5] dark:border-[#29312B] flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to ${cmt.authorName}…`}
                        aria-label={`Reply to ${cmt.authorName}`}
                        className="flex-1 h-9 px-3 text-sm rounded-sm bg-[#F7F9F5] dark:bg-[#121613] border border-[#CFD8CE] dark:border-[#344036]"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 text-xs font-semibold rounded-sm bg-[#063F22] text-white hover:bg-[#042915] cursor-pointer"
                      >
                        Post Reply
                      </button>
                    </form>
                  )}

                  {cmt.replies.length > 0 && (
                    <div className="mt-3 pl-5 border-l border-[#DCE2D9] dark:border-[#313C33] space-y-3">
                      {cmt.replies.map((rep) => (
                        <div key={rep.id} className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#141A15] dark:text-white">
                              {rep.authorName}
                            </span>
                            <RoleBadge role={rep.authorRole} />
                            <span className="text-[#647366] dark:text-[#929F94] tabular-nums">
                              {formatRelativeTime(rep.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-[#39473B] dark:text-[#C5CFC7]">
                            {rep.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
        )}
      </div>

      {/* More from same district & Related */}
      {isApproved && (sameDistrictArticles.length > 0 || relatedArticles.length > 0) && (
        <div className="space-y-10 pt-8 border-t border-[#DCE2D9] dark:border-[#2B332C]">
          {sameDistrictArticles.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
                More News from {districtName}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {sameDistrictArticles.map((art) => (
                  <ArticleCard key={art.id} article={art} />
                ))}
              </div>
            </section>
          )}
          <section className="space-y-4">
            <h2 className="font-serif text-2xl font-bold text-[#104D2B] dark:text-white">
              Related Across Tamil Nadu
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedArticles.map((art) => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
          </section>
        </div>
      )}

      {isApproved && (
        <ReportArticleModal
          article={article}
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
        />
      )}
    </div>
  );
}
