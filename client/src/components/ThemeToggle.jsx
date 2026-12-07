import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Accessible light/dark theme toggle button with smooth icon transition.
 */
export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-bark/15 bg-linen/90 text-turmeric-dark hover:bg-turmeric-light/60 dark:border-night-border dark:bg-night-elevated dark:text-turmeric dark:hover:bg-night-border transition-colors shadow-sm ${className}`}
    >
      <Sun
        className={`w-4 h-4 transition-all duration-300 ${
          isDark ? 'scale-0 rotate-90 opacity-0 absolute' : 'scale-100 rotate-0 opacity-100'
        }`}
      />
      <Moon
        className={`w-4 h-4 transition-all duration-300 ${
          isDark ? 'scale-100 rotate-0 opacity-100' : 'scale-0 -rotate-90 opacity-0 absolute'
        }`}
      />
    </button>
  );
}
