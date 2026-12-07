import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

/**
 * Top-level React error boundary to catch unexpected rendering errors cleanly.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream dark:bg-night-bg text-bark dark:text-night-text flex items-center justify-center px-4">
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-night-surface border border-red-200 dark:border-red-900/60 p-8 text-center shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-forest dark:text-night-text">
              Something went sideways
            </h1>
            <p className="text-sm text-bark/75 dark:text-night-muted">
              We hit an unexpected snag while rendering this page. Refreshing usually clears it right up.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-sage dark:text-forest-dark dark:hover:bg-sage-soft text-sm font-semibold transition"
              >
                <RefreshCw className="w-4 h-4" /> Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-bark/20 dark:border-night-border text-forest dark:text-night-text text-sm font-semibold hover:bg-linen dark:hover:bg-night-elevated transition"
              >
                <Home className="w-4 h-4" /> Go Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
