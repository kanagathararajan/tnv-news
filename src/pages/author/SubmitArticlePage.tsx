import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISTRICTS } from '../../mock/districts';
import { ARTICLE_CATEGORIES } from '../../styles/theme';
import {
  canUserEditArticle,
  canUserWriteArticles,
  validateCoverImageFile,
} from '../../utils/newsLogic';
import { EmptyState } from '../../components/common/States';

const DEFAULT_PREVIEW_IMG = '';

export function SubmitArticlePage() {
  const { currentUser, articles, submitArticle, updateArticle, pushToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editArticleId = searchParams.get('edit');

  const editingArticle = editArticleId
    ? articles.find((a) => a.id === editArticleId) ?? null
    : null;

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [districtId, setDistrictId] = useState(
    currentUser?.assignedDistrictIds?.[0] ?? 'chennai',
  );
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[0]);
  const [coverImage, setCoverImage] = useState<string>(DEFAULT_PREVIEW_IMG);
  const [imageCaption, setImageCaption] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const mountedRef = useRef(true);
  const releaseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (releaseTimerRef.current !== null) {
        window.clearTimeout(releaseTimerRef.current);
      }
      submitLockRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (editingArticle && canUserEditArticle(currentUser, editingArticle)) {
      setTitle(editingArticle.title);
      setSummary(editingArticle.summary);
      setDistrictId(editingArticle.districtId);
      setCategory(editingArticle.category);
      setCoverImage(editingArticle.coverImage || DEFAULT_PREVIEW_IMG);
      setImageCaption(editingArticle.imageCaption);
      setContent(editingArticle.content.join('\n\n'));
    }
  }, [editingArticle, currentUser]);

  // Strict Author-only access check
  if (!canUserWriteArticles(currentUser)) {
    return (
      <EmptyState
        title="Author permission required"
        description={
          currentUser
            ? 'Only users with the Author role can write or submit articles. Your current account does not have article-writing permission.'
            : 'Sign in with an Author account to write and submit articles into the district review queue.'
        }
        action={
          currentUser ? (
            <Link
              to="/"
              className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
            >
              Back to Home
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
            >
              Sign in as Author
            </Link>
          )
        }
      />
    );
  }

  if (editArticleId && (!editingArticle || !canUserEditArticle(currentUser, editingArticle))) {
    return (
      <EmptyState
        title="Cannot edit this article"
        description="You can only edit your own pending or rejected submissions."
        action={
          <Link
            to="/author/submissions"
            className="px-4 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white"
          >
            Back to My Submissions
          </Link>
        }
      />
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const validation = validateCoverImageFile(file);
    if (!validation.valid) {
      const msg = validation.error ?? 'Please upload a valid PNG, JPEG, or WebP image (max 2 MB).';
      setError(msg);
      pushToast('Invalid cover image', msg, 'error');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
        setError('');
      } else {
        const msg = 'Could not read the selected image file. Please try another image.';
        setError(msg);
        pushToast('Image upload failed', msg, 'error');
      }
      input.value = '';
    };
    reader.onerror = () => {
      const msg = 'Could not read the selected image file. Please try another image.';
      setError(msg);
      pushToast('Image upload failed', msg, 'error');
      input.value = '';
    };
    reader.onabort = () => {
      const msg = 'Image reading was cancelled. Please try uploading again.';
      setError(msg);
      pushToast('Image upload cancelled', msg, 'warning');
      input.value = '';
    };
    reader.readAsDataURL(file);
  };

  const persistArticle = (saveAsDraft: boolean) => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setIsSubmitting(true);
    setError('');
    let succeeded = false;
    try {
      if (title.trim().length < (saveAsDraft ? 3 : 8)) {
        setError(
          saveAsDraft
            ? 'Please enter at least 3 characters for your draft headline.'
            : 'Please provide a clear headline of at least 8 characters.',
        );
        return;
      }
      if (!saveAsDraft && content.trim().length < 40) {
        setError('Please enter at least 40 characters of article content.');
        return;
      }
      const payload = {
        title,
        summary,
        content,
        districtId,
        category,
        coverImage,
        imageCaption,
      };

      if (editingArticle) {
        const result = updateArticle(editingArticle.id, payload, { saveAsDraft });
        if (!result.success) {
          setError(result.error ?? 'Unable to update this article.');
          return;
        }
        succeeded = true;
        navigate(saveAsDraft ? '/author/submissions?view=articles&status=draft' : '/author/submissions?view=articles');
        return;
      }

      const created = submitArticle(payload, { saveAsDraft });
      if (created) {
        succeeded = true;
        navigate(saveAsDraft ? '/author/submissions?view=articles&status=draft' : '/author/submissions?view=articles');
      } else {
        setError('Unable to submit the article. Please verify your permissions and cover image size, then try again.');
      }
    } finally {
      if (!succeeded) {
        submitLockRef.current = false;
        setIsSubmitting(false);
      } else {
        // Keep the lock through the navigation frame so rapid double-clicks cannot duplicate.
        releaseTimerRef.current = window.setTimeout(() => {
          submitLockRef.current = false;
          if (mountedRef.current) setIsSubmitting(false);
        }, 800);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    persistArticle(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b-2 border-[#064B2F] dark:border-[#F5C400] pb-3">
        <p className="text-xs font-semibold text-[#064B2F] dark:text-[#F5C400]">
          Author Desk
        </p>
        <h1 className="font-serif text-3xl font-bold text-[#141A15] dark:text-white mt-0.5">
          {editingArticle ? 'Edit & Resubmit Article' : 'Submit a News Article'}
        </h1>
        <p className="text-sm text-[#626B64] dark:text-[#A4B0A6] mt-1">
          Submitted stories enter the Pending Review queue for the selected district’s assigned District Admins.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white/95 dark:bg-[#161C18]/95 border border-[#DFD9CC] dark:border-[#29322C] rounded-[4px] p-6 space-y-5"
      >
        {error && (
          <div role="alert" className="p-3 rounded-[4px] bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="art-title" className="block text-xs font-semibold">
            Article Headline *
          </label>
          <input
            id="art-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Community Volunteers Restore Five Neighborhood Water Tanks"
            className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="art-district" className="block text-xs font-semibold">
              Target District *
            </label>
            <select
              id="art-district"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
            >
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="art-category" className="block text-xs font-semibold">
              Category *
            </label>
            <select
              id="art-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
            >
              {ARTICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="art-summary" className="block text-xs font-semibold">
            Short Summary / Deck
          </label>
          <input
            id="art-summary"
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise 1-2 sentence summary shown on article cards"
            className="w-full h-10 px-3 text-sm rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        {/* Cover image upload with live preview */}
        <div className="space-y-2">
          <label htmlFor="art-cover" className="block text-xs font-semibold">
            Cover Image (Local preview only)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-5 relative aspect-[16/10] rounded-[4px] overflow-hidden border border-[#DFD9CC] dark:border-[#29322C] bg-[#EFECE3] dark:bg-[#1E261F]">
              {coverImage ? (
                <img
                  src={coverImage}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center px-4 text-center text-xs text-[#626B64] dark:text-[#9CA89E]">
                  No cover image selected
                </div>
              )}
              {coverImage !== DEFAULT_PREVIEW_IMG && (
                <button
                  type="button"
                  onClick={() => setCoverImage(DEFAULT_PREVIEW_IMG)}
                  aria-label="Reset cover image"
                  className="absolute top-2 right-2 p-1 rounded-[4px] bg-black/60 text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="sm:col-span-7 space-y-2.5">
              <label
                htmlFor="art-cover"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-[4px] border border-[#064B2F] text-[#064B2F] dark:border-[#F5C400] dark:text-[#F5C400] hover:bg-[#EFF5F0] dark:hover:bg-[#232B24] cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Upload PNG / JPEG
              </label>
              <input
                id="art-cover"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Optional photo caption / credit"
                aria-label="Photo caption"
                className="w-full h-9 px-3 text-xs rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="art-content" className="block text-xs font-semibold">
            Article Content * (separate paragraphs with a blank line)
          </label>
          <textarea
            id="art-content"
            rows={8}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the full factual report covering who, what, where, and community impact…"
            className="w-full p-3 text-sm leading-relaxed rounded-[4px] bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Link
            to="/author/submissions"
            className="px-4 py-2 text-sm font-medium rounded-[4px] border border-[#CFD8CE] dark:border-[#39423A] focus-visible:outline-2 focus-visible:outline-[#064B2F]"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => persistArticle(true)}
            className="px-4 py-2 text-sm font-semibold rounded-[4px] border border-[#064B2F] dark:border-[#F5C400] text-[#064B2F] dark:text-[#F5C400] hover:bg-[#EAF1EC] dark:hover:bg-[#193022] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
          >
            Save as Draft
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 text-sm font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] disabled:opacity-60 disabled:cursor-not-allowed text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
          >
            {editingArticle && editingArticle.status !== 'draft'
              ? 'Save & Resubmit'
              : 'Submit for Review'}
          </button>
        </div>
      </form>
    </div>
  );
}
