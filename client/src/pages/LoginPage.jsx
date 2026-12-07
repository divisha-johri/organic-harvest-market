import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, Eye, EyeOff, KeyRound, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage, requestPasswordReset } from '../services/api';
import Button from '../components/Button';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-bark/15 bg-cream/50 text-bark placeholder:text-bark/60 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 dark:border-night-border dark:bg-night-elevated dark:text-night-text dark:placeholder:text-night-muted/70 dark:focus:ring-night-accent/40';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.31h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.67Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.93.46 3.76 1.28 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

/**
 * Always renders the "or" divider and Google Sign-In UI below primary auth submit.
 * Falls back cleanly if VITE_GOOGLE_CLIENT_ID is missing or blocked by an extension.
 */
export function GoogleAuthSection({
  onCredential,
  onError,
  text = 'continue_with',
  disabled = false,
}) {
  const { showToast } = useToast();
  const gsiContainerRef = useRef(null);
  const [gsiUnavailable, setGsiUnavailable] = useState(false);

  useEffect(() => {
    if (!googleClientId) return undefined;
    const container = gsiContainerRef.current;
    if (!container) return undefined;

    const hasMountedButton = () =>
      Boolean(container.querySelector('iframe, [role="button"], .nsm7Bb-HzV7m-LgbsSe'));

    if (hasMountedButton()) {
      setGsiUnavailable(false);
      return undefined;
    }

    let observer;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (hasMountedButton()) {
          setGsiUnavailable(false);
          observer.disconnect();
        }
      });
      observer.observe(container, { childList: true, subtree: true });
    }

    const timeoutId = setTimeout(() => {
      if (!hasMountedButton()) {
        setGsiUnavailable(true);
      }
    }, 2500);

    return () => {
      clearTimeout(timeoutId);
      observer?.disconnect();
    };
  }, []);

  const handleFallbackClick = () => {
    if (!googleClientId) {
      showToast('Google Sign-In is not configured for this environment yet.', 'warning');
      return;
    }
    showToast(
      'Google Sign-In could not load in this browser. Check ad-blockers or use email above.',
      'warning'
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-bark/65 dark:text-night-muted">
        <span className="h-px flex-1 bg-bark/15 dark:bg-night-border" />
        <span className="uppercase tracking-wider font-semibold">or</span>
        <span className="h-px flex-1 bg-bark/15 dark:bg-night-border" />
      </div>

      {googleClientId && !gsiUnavailable ? (
        <div ref={gsiContainerRef} className="flex justify-center min-h-[44px]">
          <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
            <GoogleLogin
              onSuccess={(res) => {
                if (res?.credential) {
                  onCredential?.(res.credential);
                } else {
                  onError?.();
                }
              }}
              onError={() => {
                setGsiUnavailable(true);
                onError?.();
              }}
              text={text}
              shape="pill"
              theme="outline"
              size="large"
              width="320"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            disabled={disabled}
            onClick={handleFallbackClick}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full border border-bark/20 bg-white hover:bg-linen text-bark dark:border-night-border dark:bg-night-elevated dark:hover:bg-night-border dark:text-night-text text-sm font-semibold shadow-sm transition disabled:opacity-60"
          >
            <GoogleLogoIcon />
            <span>Continue with Google</span>
          </button>
          {googleClientId && gsiUnavailable && (
            <p
              role="status"
              className="text-center text-xs text-bark/75 dark:text-night-muted leading-relaxed"
            >
              Google Sign-In failed to load (it may be blocked by a browser extension or third-party cookie blocker). You can still continue with email above.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  const { login, loginWithGoogle, completePasswordReset } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state?.from;
  const searchParams = new URLSearchParams(location.search);
  const urlMode = searchParams.get('mode');
  const urlToken = searchParams.get('token') || '';
  const redirectTo =
    (fromState ? `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}` : null) ||
    searchParams.get('redirectTo') ||
    '/';
  const pendingCartItem = location.state?.pendingCartItem;

  const [view, setView] = useState(urlMode === 'reset' ? 'reset' : urlMode === 'forgot' ? 'forgot' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [resetPreview, setResetPreview] = useState(null);
  const [resetToken, setResetToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    if (urlMode === 'reset') {
      setView('reset');
      if (urlToken) setResetToken(urlToken);
    } else if (urlMode === 'forgot') {
      setView('forgot');
    }
  }, [urlMode, urlToken]);

  const finishAuthSuccess = (user, greetingPrefix = 'Welcome back') => {
    const firstName = (user?.name || 'Friend').split(' ')[0];
    if (pendingCartItem?.product) {
      const qty = pendingCartItem.quantity || 1;
      addToCart(pendingCartItem.product, qty, user.id || user._id);
      showToast(
        `${greetingPrefix}, ${firstName}! Added ${pendingCartItem.product.name} to your basket.`
      );
    } else {
      showToast(`${greetingPrefix}, ${firstName}!`);
    }
    navigate(redirectTo, { replace: true });
  };

  const performLogin = async (creds) => {
    setSubmitting(true);
    try {
      const user = await login(creds);
      finishAuthSuccess(user);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credential) => {
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(credential);
      finishAuthSuccess(user, 'Welcome');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Google Sign-In failed. Please try again.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin({ email, password, rememberMe });
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResetPreview(null);
    try {
      const res = await requestPasswordReset(forgotEmail);
      showToast(res.message || 'Password reset instructions ready.');
      if (res?.data?.resetToken) {
        setResetPreview(res.data);
        setResetToken(res.data.resetToken);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await completePasswordReset({ token: resetToken, password: newPassword });
      finishAuthSuccess(user, 'Password updated — welcome');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-night-surface border border-bark/10 dark:border-night-border p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-forest text-cream dark:bg-night-elevated dark:border dark:border-night-border flex items-center justify-center mx-auto mb-3">
            {view === 'login' ? (
              <Sprout className="w-6 h-6 text-sage dark:text-night-accent" />
            ) : (
              <KeyRound className="w-6 h-6 text-sage dark:text-night-accent" />
            )}
          </div>
          <h1 className="font-serif text-2xl font-bold text-forest dark:text-night-text">
            {view === 'login'
              ? 'Welcome Back'
              : view === 'forgot'
                ? 'Reset Your Password'
                : 'Choose a New Password'}
          </h1>
          <p className="text-sm text-bark/75 dark:text-night-muted mt-1">
            {view === 'login'
              ? 'Log in to order fresh farm produce'
              : view === 'forgot'
                ? 'Enter your account email to generate a 15-minute reset link'
                : 'Enter your reset token and a new password'}
          </p>
        </div>

        {view === 'login' && (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bark/70 hover:text-forest hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-border transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 text-bark/80 dark:text-night-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-bark/25 text-terracotta focus:ring-forest/30 dark:bg-night-elevated dark:border-night-border"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setResetPreview(null);
                    setView('forgot');
                  }}
                  className="font-semibold text-forest hover:text-terracotta dark:text-night-accent dark:hover:text-turmeric transition"
                >
                  Forgot password?
                </button>
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Signing in...' : 'Log In'}
              </Button>
            </form>

            <GoogleAuthSection
              disabled={submitting}
              text="continue_with"
              onCredential={handleGoogleSuccess}
              onError={() => showToast('Google Sign-In was cancelled or failed.', 'error')}
            />

            <p className="text-center text-sm text-bark/75 dark:text-night-muted">
              New to GreenRoots?{' '}
              <Link
                to="/register"
                state={location.state}
                className="font-semibold text-forest dark:text-night-accent hover:underline"
              >
                Create an account
              </Link>
            </p>
          </>
        )}

        {view === 'forgot' && (
          <div className="space-y-4">
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Account Email Address
                </label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Generating Link...' : 'Send Reset Link'}
              </Button>
            </form>

            {resetPreview?.resetToken && (
              <div className="rounded-2xl bg-sage-soft/50 dark:bg-emerald-950/60 border border-leaf/30 dark:border-emerald-800 p-4 space-y-2.5 text-xs">
                <p className="font-semibold text-forest dark:text-night-accent">
                  Dev / Demo Reset Token Ready (valid {resetPreview.expiresInMinutes} min)
                </p>
                <p className="font-mono break-all text-[11px] bg-white/80 dark:bg-night-bg px-2.5 py-1.5 rounded-lg text-bark dark:text-night-text">
                  {resetPreview.resetToken}
                </p>
                <button
                  type="button"
                  onClick={() => setView('reset')}
                  className="w-full py-2 rounded-full bg-forest text-cream hover:bg-forest-light dark:bg-turmeric dark:text-night-bg font-semibold transition"
                >
                  Continue to Set New Password
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setView('login')}
              className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-forest dark:text-night-accent hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
            </button>
          </div>
        )}

        {view === 'reset' && (
          <div className="space-y-4">
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  Reset Token
                </label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-bark/80 dark:text-night-muted mb-1">
                  New Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className={`${INPUT_CLASS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-bark/70 hover:text-forest hover:bg-linen dark:text-night-muted dark:hover:text-night-text dark:hover:bg-night-border transition"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? 'Updating Password...' : 'Update Password & Sign In'}
              </Button>
            </form>

            <button
              type="button"
              onClick={() => setView('login')}
              className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-forest dark:text-night-accent hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Log In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
