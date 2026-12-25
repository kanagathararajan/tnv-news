import { useEffect, useState } from 'react';
import { Newspaper } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'TNV Dispatch',
  eager = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBF1E8] dark:bg-[#1E261F] text-[#176B3A] dark:text-[#FACC15] p-4 ${className}`}
        role="img"
        aria-label={alt || fallbackLabel}
      >
        <Newspaper className="h-8 w-8 opacity-65 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide text-center text-[#104D2B] dark:text-[#D9E2DA]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
