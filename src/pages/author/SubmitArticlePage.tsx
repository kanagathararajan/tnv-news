import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DISTRICTS } from '../../mock/districts';
import { ARTICLE_CATEGORIES, PLATFORM_CONFIG } from '../../styles/theme';
import { canUserSubmitArticle } from '../../utils/newsLogic';
import { EmptyState } from '../../components/common/States';

const DEFAULT_PREVIEW_IMG = '/src/assets/images/tnv_chennai_cleanup_1797861408083.jpg';

export function SubmitArticlePage() {
  const { currentUser, submitArticle } = useApp();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [districtId, setDistrictId] = useState('chennai');
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[0]);
  const [coverImage, setCoverImage] = useState<string>(DEFAULT_PREVIEW_IMG);
  const [imageCaption, setImageCaption] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  if (!canUserSubmitArticle(currentUser, PLATFORM_CONFIG.allowReadersToSubmitArticles)) {
    return (
      <EmptyState
        title="Volunteer Author access required"
        description="Sign in with the Volunteer Author demonstration account (author@tnvnews.demo) to submit articles into the district moderation queue."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] text-white">
            Sign in as Author
          </Link>
        }
      />
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid PNG or JPEG image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 8) {
      setError('Please provide a clear headline of at least 8 characters.');
      return;
    }
    if (content.trim().length < 40) {
      setError('Please enter at least 40 characters of article content.');
      return;
    }
    const created = submitArticle({
      title,
      summary,
      content,
      districtId,
      category,
      coverImage,
      imageCaption,
    });
    if (created) {
      navigate('/author/submissions');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
        <p className="text-xs font-semibold text-[#176B3A] dark:text-[#FACC15]">
          Volunteer Author Desk
        </p>
        <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white mt-0.5">
          Submit a News Article
        </h1>
        <p className="text-sm text-[#556357] dark:text-[#A4B0A6] mt-1">
          Submitted stories enter the Pending Review queue for the selected district’s Primary District Admin.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#1A1E1B] border border-[#DCE2D9] dark:border-[#2B332C] rounded-sm p-6 space-y-5"
      >
        {error && (
          <div role="alert" className="p-3 rounded-sm bg-[#FEF2F2] dark:bg-[#341A1A] border border-[#F2C3C3] dark:border-[#6F2A2A] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]">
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
            className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
              className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
              className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
            className="w-full h-10 px-3 text-sm rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        {/* Cover image upload with live preview */}
        <div className="space-y-2">
          <label htmlFor="art-cover" className="block text-xs font-semibold">
            Cover Image (Local preview only)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-5 relative aspect-[16/10] rounded-sm overflow-hidden border border-[#DCE2D9] dark:border-[#2B332C] bg-[#EBF1E8] dark:bg-[#1E261F]">
              {coverImage && (
                <img
                  src={coverImage}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              )}
              {coverImage !== DEFAULT_PREVIEW_IMG && (
                <button
                  type="button"
                  onClick={() => setCoverImage(DEFAULT_PREVIEW_IMG)}
                  aria-label="Reset cover image"
                  className="absolute top-2 right-2 p-1 rounded-sm bg-black/60 text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="sm:col-span-7 space-y-2.5">
              <label
                htmlFor="art-cover"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-sm border border-[#176B3A] text-[#176B3A] dark:border-[#FACC15] dark:text-[#FACC15] hover:bg-[#EFF5F0] dark:hover:bg-[#232B24] cursor-pointer"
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
                className="w-full h-9 px-3 text-xs rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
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
            className="w-full p-3 text-sm leading-relaxed rounded-sm bg-white dark:bg-[#141815] border border-[#C6D1C4] dark:border-[#344036]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/author/submissions"
            className="px-4 py-2 text-sm font-medium rounded-sm border border-[#CFD8CE] dark:border-[#39423A]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold rounded-sm bg-[#176B3A] hover:bg-[#104D2B] text-white cursor-pointer"
          >
            Submit for Review
          </button>
        </div>
      </form>
    </div>
  );
}
