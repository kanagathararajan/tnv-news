import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
} from 'lucide-react';
import { Article } from '../../types';
import { getDistrictName } from '../../mock/districts';
import { formatShortDate, getEstimatedReadTime } from '../../utils/newsLogic';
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
    }, 7000);
    return () => clearInterval(timer);
  }, [articles.length]);

  if (articles.length === 0) {
    return (
      <section
        aria-label="Featured news carousel"
        className="bg-white dark:bg-[#161C18] border border-dashed border-[#CFC9BA] dark:border-[#2E3831] rounded-[4px] p-8 text-center"
      >
        <p className="font-serif text-lg font-bold text-[#064B2F] dark:text-white">
          No Featured News Selected
        </p>
        <p className="mt-1 text-sm text-[#626B64] dark:text-[#9FAEA1]">
          The editorial desk has not selected any published articles for the lead showcase.
        </p>
      </section>
    );
  }

  const current = articles[index] ?? articles[0];
  const readMinutes = getEstimatedReadTime(current);
  const displayCategory =
    current.category === 'Natural Disasters' ? 'Disaster & Relief' : current.category;
  const prev = () => setIndex((i) => (i - 1 + articles.length) % articles.length);
  const next = () => setIndex((i) => (i + 1) % articles.length);

  return (
    <section
      aria-label="Featured news carousel"
      className="bg-[#064B2F] dark:bg-[#003D26] rounded-[4px] overflow-hidden border border-[#DCD6C8] dark:border-[#24392C]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[340px] lg:min-h-[388px]">
        {/* Crisp un-obscured lead photograph */}
        <div className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#002D1B]">
          <Link
            to={`/article/${current.id}`}
            tabIndex={-1}
            aria-hidden="true"
            className="block w-full h-full"
          >
            <EditorialImage
              src={current.coverImage}
              alt=""
              eager
              className="w-full h-full lg:absolute lg:inset-0"
              fallbackLabel={getDistrictName(current.districtId)}
            />
          </Link>

          {articles.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous featured story"
                className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-[4px] bg-black/55 hover:bg-[#064B2F] text-white border border-white/25 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next featured story"
                className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-[4px] bg-black/55 hover:bg-[#064B2F] text-white border border-white/25 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] bg-black/55"
                role="tablist"
                aria-label="Featured story slides"
              >
                {articles.map((slide, slideIdx) => {
                  const isActive = slideIdx === index;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Show featured story ${slideIdx + 1}: ${slide.title}`}
                      onClick={() => setIndex(slideIdx)}
                      className={`h-1.5 rounded-[1px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5C400] ${
                        isActive
                          ? 'w-5 bg-[#F5C400]'
                          : 'w-2 bg-white/65 hover:bg-white'
                      }`}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Restrained dark-green editorial panel */}
        <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 bg-[#064B2F] dark:bg-[#003D26] text-white">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span className="text-[#F5C400]">{getDistrictName(current.districtId)}</span>
              <span className="text-white/40" aria-hidden="true">·</span>
              <span className="text-white/85">{displayCategory}</span>
            </div>

            <Link to={`/article/${current.id}`} className="block mt-2.5 group">
              <h2 className="font-serif text-[21px] sm:text-[23px] xl:text-[22px] font-bold leading-[1.24] text-white group-hover:text-[#F5C400] transition-colors headline-balance line-clamp-5">
                {current.title}
              </h2>
            </Link>

            <p className="mt-2.5 text-[13px] sm:text-[13.5px] text-white/82 leading-[1.58] line-clamp-3">
              {current.summary}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-white/18 space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/82">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-white/65 shrink-0" aria-hidden="true" />
                <span>{current.authorName}</span>
              </span>
              <span className="text-white/30" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-white/65 shrink-0" aria-hidden="true" />
                {formatShortDate(current.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-white/65 shrink-0" aria-hidden="true" />
                {readMinutes} min read
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <Link
                to={`/article/${current.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold rounded-[4px] bg-[#F5C400] text-[#003D26] hover:bg-[#E0B300] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                Read Full Story
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {articles.length > 1 && (
                <span className="text-[11px] font-medium text-white/65 tabular-nums">
                  {index + 1} / {articles.length}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
