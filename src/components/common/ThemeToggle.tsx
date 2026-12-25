import { Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center gap-0.5 h-8 p-0.5 rounded-full transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
        onDark
          ? 'bg-white/95 dark:bg-[#0D2E1B] border border-white/30 dark:border-[#FACC15]/40'
          : 'bg-[#EDE8DA] dark:bg-[#1E2620] border border-[#D4CFC0] dark:border-[#344036]'
      }`}
    >
      <span
        className={`h-6 w-6 rounded-full inline-flex items-center justify-center transition-all ${
          !isDark
            ? 'bg-[#FACC15]/35 text-[#1A2616]'
            : 'text-white/55'
        }`}
        aria-hidden="true"
      >
        <Sun className="h-3.5 w-3.5" />
      </span>
      <span
        className={`h-6 w-6 rounded-full inline-flex items-center justify-center transition-all ${
          isDark
            ? 'bg-[#FACC15] text-[#111812]'
            : 'text-[#3D4B3F]/75'
        }`}
        aria-hidden="true"
      >
        <Moon className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
