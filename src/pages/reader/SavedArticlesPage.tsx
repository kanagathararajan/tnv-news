import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ArticleCard } from '../../components/news/ArticleCard';
import { EmptyState } from '../../components/common/States';

export function SavedArticlesPage() {
  const { currentUser, articles, userBookmarks } = useApp();

  if (!currentUser) {
    return (
      <EmptyState
        title="Sign in to view Saved Articles"
        description="Bookmark stories while reading and return to your personal reading list anytime."
        action={
          <Link to="/login" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white">
            Login
          </Link>
        }
      />
    );
  }

  const saved = articles.filter(
    (a) => a.status === 'approved' && userBookmarks.includes(a.id),
  );

  return (
    <div className="space-y-6">
      <div className="border-b-2 border-[#176B3A] dark:border-[#FACC15] pb-3">
        <h1 className="font-serif text-3xl font-bold text-[#104D2B] dark:text-white">
          Saved Articles
        </h1>
      </div>

      {saved.length === 0 ? (
        <EmptyState
          title="No saved articles yet"
          description="Click the bookmark icon on any article card to keep stories in this reading list."
          action={
            <Link to="/" className="px-4 py-2 text-sm font-semibold rounded-sm bg-[#063F22] text-white">
              Explore Front Page
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {saved.map((art) => (
            <ArticleCard key={art.id} article={art} />
          ))}
        </div>
      )}
    </div>
  );
}
