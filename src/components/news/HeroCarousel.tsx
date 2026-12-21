import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { Article } from '../../types';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate } from '../../utils/newsLogic';
import { EditorialImage } from '../common/EditorialImage';

interface HeroCarouselProps {
  articles: Article[];
}

export function HeroCarousel({ articles }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index >= articles.length) {
      setIndex(0);
    }
  }, [articles.length, index]);

  useEffect(() => {
    if (articles.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % articles.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [articles.length]);

  if (articles.length === 0) {
    return (
      <section
        aria-label="Featured news carousel"
        className="bg-white dark:bg-[#1A1E1B] border border-dashed border-[#C8D3C6] dark:border-[#344036] rounded-sm p-8 text-center"
      >
        <p className="font-serif text-lg font-bold text-[#104D2B] dark:text-white">
          No Featured News Selected
        </p>
        <p className="mt-1 text-sm text-[#556357] dark:text-[#9FAEA1]">
          The editorial desk has not selected any published articles for the hero carousel.
        </p>
      </section>
    );
  }

  const current = articles[index] ?? articles[0];
  const prev = () => setIndex((i) => (i - 1 + articles.length) % articles.length);
  const next = () => setIndex((i) => (i + 1) % articles.length);

  return (
    <section
      aria-label="Featured news carousel"
      className="relative bg-[#0E1E14] rounded-sm overflow-hidden border border-[#C9D3C7] dark:border-[#2A332C]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px] lg:min-h-[430px]">
        {/* Photographic plate */}
        <div className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#102819]">
          <EditorialImage
            src={current.coverImage}
            alt={current.title}
            className="w-full h-full lg:absolute lg:inset-0"
            fallbackLabel={getDistrictName(current.districtId)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0E1E14]/40 pointer-events-none" />
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 text-xs font-medium text-white/90 bg-black/50 backdrop-blur-[2px] px-2.5 py-1 rounded-sm">
            Featured {index + 1} / {articles.length}
          </div>
        </div>

        {/* Editorial lead panel */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 bg-[#0E2416] text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#FACC15] font-semibold tracking-wide">
              <span>{getDistrictName(current.districtId)}</span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="text-white/80 font-normal">{current.category}</span>
            </div>

            <Link to={`/article/${current.id}`}>
              <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold leading-[1.18] text-white hover:text-[#FACC15] transition-colors headline-balance">
                {current.title}
              </h2>
            </Link>

            <p className="mt-3.5 text-sm sm:text-[15px] text-white/80 leading-relaxed line-clamp-3">
              {current.summary}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 space-y-4">
            <div className="flex items-center justify-between gap-3 text-xs text-white/75">
              <span>By {current.authorName}</span>
              <span className="tabular-nums">
                {formatShortDate(current.publishedAt)} · {current.readTimeMinutes} min read
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <Link
                to={`/article/${current.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-sm bg-[#FACC15] text-[#111812] hover:bg-[#EAB308] transition-colors whitespace-nowrap"
              >
                Read full story
                <ArrowRight className="h-4 w-4" />
              </Link>

              {articles.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prev}
                    aria-label="Previous featured story"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-white/25 text-white hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    aria-label="Next featured story"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-white/25 text-white hover:border-[#FACC15] hover:text-[#FACC15] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
