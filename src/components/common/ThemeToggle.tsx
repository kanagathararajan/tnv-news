import { Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ThemeToggle({ onDark = false }: { onDark?: boolean }) {
  const { theme, toggleTheme } = useApp();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      className={`inline-flex items-center justify-center h-9 w-9 rounded-md transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
        onDark
          ? 'text-white/90 hover:text-[#FACC15] hover:bg-white/10'
          : 'text-[#2C3A2F] dark:text-[#DCE4DD] hover:bg-[#EBF1E8] dark:hover:bg-[#222923]'
      }`}
    >
      {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
