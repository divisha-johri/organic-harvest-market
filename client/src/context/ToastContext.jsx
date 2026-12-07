import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), 3800);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3.5 shadow-float border text-sm font-medium transition-all ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/95 dark:border-red-800 dark:text-red-100'
                : toast.type === 'warning'
                  ? 'bg-turmeric-light border-turmeric/40 text-bark dark:bg-amber-950/95 dark:border-amber-700 dark:text-amber-100'
                  : 'bg-forest text-cream border-leaf/40 dark:bg-night-elevated dark:text-night-text dark:border-night-border'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-300 shrink-0 mt-0.5" />
            ) : toast.type === 'warning' ? (
              <AlertCircle className="w-5 h-5 text-turmeric-dark dark:text-turmeric shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-sage-soft dark:text-night-accent shrink-0 mt-0.5" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-full opacity-75 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-white/60 transition"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
