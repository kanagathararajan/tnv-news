import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search articles, districts, or authors…',
  className = '',
}: SearchBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={`relative flex items-center ${className}`}
    >
      <Search className="h-4 w-4 absolute left-3 text-[#5E6D61] dark:text-[#96A398] pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full h-10 pl-9 pr-9 text-sm rounded-sm bg-white dark:bg-[#1E241F] border border-[#CFD8CE] dark:border-[#333D35] text-[#141A15] dark:text-[#EEF2EC] placeholder:text-[#748276] dark:placeholder:text-[#7F8C81] focus:outline-none focus:border-[#176B3A] dark:focus:border-[#FACC15]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 text-[#667568] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
