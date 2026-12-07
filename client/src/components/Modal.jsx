import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Reusable accessible modal dialog with Escape-key and backdrop dismissal.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-forest-dark/55 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border rounded-3xl ${maxWidthClass} w-full p-6 shadow-float max-h-[90vh] overflow-y-auto transition-all`}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-bark/10 dark:border-night-border">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-night-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-linen dark:hover:bg-night-elevated text-bark/75 dark:text-night-muted transition focus-visible:ring-2 focus-visible:ring-terracotta/50"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
